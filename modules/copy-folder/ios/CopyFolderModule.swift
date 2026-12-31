import ExpoModulesCore
import UIKit
import UniformTypeIdentifiers

/// La carpeta que se crea dentro de la que elige la persona.
private let ours = "Fortka"

/// La copia automática del iPhone. Una app no puede escribir donde quiera: la persona elige una carpeta y ese permiso se
/// guarda para las siguientes veces.
public class CopyFolderModule: Module {
  fileprivate var picking: Picking?

  public func definition() -> ModuleDefinition {
    Name("GymCopyFolder")

    // La copia se hace al salir, y el iPhone duerme la app a los pocos segundos.
    OnAppEntersBackground {
      MainActor.assumeIsolated { Awake.shared.stay(seconds: 25) }
    }

    Function("rest") { () -> Void in
      Task { @MainActor in Awake.shared.finish() }
    }

    AsyncFunction("pick") { (promise: Promise) in
      MainActor.assumeIsolated { self.show(promise) }
    }.runOnQueue(.main)

    AsyncFunction("list") { (bookmark: String) -> [String: Any] in
      try within(bookmark) { folder, fresh in
        // Sin la carpeta Fortka no hay nada; si está y no se deja leer, es un error.
        var names: [String] = []
        if FileManager.default.fileExists(atPath: folder.path) {
          names = try FileManager.default.contentsOfDirectory(atPath: folder.path)
        }
        return ["names": names.map(realName), "bookmark": fresh]
      }
    }

    AsyncFunction("write") { (bookmark: String, name: String, text: String) -> Void in
      try within(bookmark) { folder, _ in
        try coordinate(folder.appendingPathComponent(name), .forReplacing) { place in
          try FileManager.default.createDirectory(
            at: place.deletingLastPathComponent(), withIntermediateDirectories: true)
          try Data(text.utf8).write(to: place, options: .atomic)
        }
      }
    }

    AsyncFunction("remove") { (bookmark: String, names: [String]) -> Void in
      try within(bookmark) { folder, _ in
        var problem: Error?
        for name in names {
          // La que iCloud ya sacó del iPhone queda con otro nombre.
          for file in [name, ".\(name).icloud"] {
            let place = folder.appendingPathComponent(file)
            guard FileManager.default.fileExists(atPath: place.path) else { continue }
            do {
              try coordinate(place, .forDeleting) { try FileManager.default.removeItem(at: $0) }
            } catch {
              problem = error
            }
          }
        }
        if let problem { throw problem }
      }
    }
  }
}

extension CopyFolderModule {
  @MainActor fileprivate func show(_ promise: Promise) {
    guard picking == nil, let screen = appContext?.utilities?.currentViewController() else {
      promise.reject(CopyFolderException("picker"))
      return
    }
    let picking = Picking { [weak self] url in
      self?.picking = nil
      guard let url else {
        promise.resolve()
        return
      }
      do {
        let folder = try describe(url)
        promise.resolve(folder)
      } catch {
        promise.reject(error)
      }
    }
    self.picking = picking
    let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.folder])
    picker.delegate = picking
    picker.presentationController?.delegate = picking
    screen.present(picker, animated: true)
  }
}

/// Lo que se guarda de la carpeta elegida.
private func describe(_ url: URL) throws -> [String: Any] {
  let open = url.startAccessingSecurityScopedResource()
  defer { if open { url.stopAccessingSecurityScopedResource() } }
  let name = url.lastPathComponent
  return [
    "bookmark": try bookmark(of: url),
    "name": name,
    "path": url.path,
    "cloud": url.path.contains("/Mobile Documents/") || FileManager.default.isUbiquitousItem(at: url),
    "root": name == "com~apple~CloudDocs" || name == "File Provider Storage",
  ]
}

private func bookmark(of url: URL) throws -> String {
  try url.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil)
    .base64EncodedString()
}

/// Entra a la carpeta con el permiso guardado. `work` recibe la carpeta Fortka y el permiso, renovado si ya estaba viejo.
private func within<T>(_ saved: String, _ work: (URL, String) throws -> T) throws -> T {
  guard let data = Data(base64Encoded: saved) else { throw CopyFolderException("bookmark") }
  var stale = false
  let url = try URL(resolvingBookmarkData: data, bookmarkDataIsStale: &stale)
  let open = url.startAccessingSecurityScopedResource()
  defer { if open { url.stopAccessingSecurityScopedResource() } }
  // El permiso sigue a la carpeta hasta «Eliminado»: ahí las copias se perderían.
  guard !url.path.contains("/.Trash"), FileManager.default.fileExists(atPath: url.path) else {
    throw CopyFolderException("gone")
  }
  let fresh = stale ? (try? bookmark(of: url)) ?? saved : saved
  let folder = url.lastPathComponent == ours ? url : url.appendingPathComponent(ours, isDirectory: true)
  return try work(folder, fresh)
}

/// Escribe o borra avisándoles a iCloud y a las otras apps, como lo pide Apple.
private func coordinate(
  _ url: URL, _ options: NSFileCoordinator.WritingOptions, _ work: (URL) throws -> Void
) throws {
  var refused: NSError?
  var failed: Error?
  NSFileCoordinator().coordinate(writingItemAt: url, options: options, error: &refused) { place in
    do { try work(place) } catch { failed = error }
  }
  if let refused { throw refused }
  if let failed { throw failed }
}

/// ".copia.json.icloud" es "copia.json", que está en iCloud pero ya no en el iPhone.
private func realName(_ name: String) -> String {
  name.hasPrefix(".") && name.hasSuffix(".icloud") ? String(name.dropFirst().dropLast(7)) : name
}

/// Responde una sola vez, se elija una carpeta, se cancele o se baje la ventana.
@MainActor
private final class Picking: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
  private var answer: ((URL?) -> Void)?

  init(_ answer: @escaping (URL?) -> Void) {
    self.answer = answer
  }

  private func reply(_ url: URL?) {
    let answer = self.answer
    self.answer = nil
    answer?(url)
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    reply(urls.first)
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    reply(nil)
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    reply(nil)
  }
}

/// Le pide al iPhone unos segundos para terminar con la app por fuera.
@MainActor
private final class Awake {
  static let shared = Awake()
  private var task = UIBackgroundTaskIdentifier.invalid
  private var turn = 0

  func stay(seconds: UInt64) {
    finish()
    turn += 1
    let mine = turn
    task = UIApplication.shared.beginBackgroundTask(withName: "Copia automatica") { self.finish() }
    Task { @MainActor in
      try? await Task.sleep(nanoseconds: seconds * 1_000_000_000)
      if mine == self.turn { self.finish() }
    }
  }

  func finish() {
    guard task != .invalid else { return }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}

internal class CopyFolderException: GenericException<String> {
  override var reason: String {
    param
  }
}
