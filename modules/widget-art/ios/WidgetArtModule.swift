import ExpoModulesCore
import UIKit

/// Un trazo: cada orden (0 mover, 1 línea, 2 curva, 3 cerrar) y, después, sus puntos. Ver `src/domain/svg-path.ts`.
private struct Layer: Decodable {
  let d: [CGFloat]
  let fill: String?
  let stroke: String?
  let width: CGFloat?
  let round: Bool?
  /// En vez de un trazo: una imagen que llena todo el dibujo.
  let image: String?

  var path: UIBezierPath {
    let path = UIBezierPath()
    var i = 0
    func point() -> CGPoint {
      defer { i += 2 }
      return CGPoint(x: d[i], y: d[i + 1])
    }
    while i < d.count {
      let order = d[i]
      i += 1
      switch order {
      case 0: path.move(to: point())
      case 1: path.addLine(to: point())
      case 2:
        let (a, b, end) = (point(), point(), point())
        path.addCurve(to: end, controlPoint1: a, controlPoint2: b)
      default: path.close()
      }
    }
    return path
  }

  func draw(in size: CGSize) {
    if let image {
      if let url = URL(string: image), let data = try? Data(contentsOf: url) {
        UIImage(data: data)?.draw(in: CGRect(origin: .zero, size: size))
      }
      return
    }
    let path = self.path
    if let fill {
      color(fill).setFill()
      path.fill()
    }
    if let stroke {
      color(stroke).setStroke()
      path.lineWidth = width ?? 1
      if round == true {
        path.lineCapStyle = .round
        path.lineJoinStyle = .round
      }
      path.stroke()
    }
  }
}

private struct Art: Decodable {
  let name: String
  let width: CGFloat
  let height: CGFloat
  let layers: [Layer]
}

/// "#RRGGBB" o "#RRGGBBAA".
private func color(_ hex: String) -> UIColor {
  let digits = hex.dropFirst()
  let value = UInt64(digits, radix: 16) ?? 0
  let rgba = digits.count == 8 ? value : value << 8 | 0xFF
  func part(_ shift: UInt64) -> CGFloat { CGFloat(rgba >> shift & 0xFF) / 255 }
  return UIColor(red: part(24), green: part(16), blue: part(8), alpha: part(0))
}

/// Le pide al iPhone unos segundos para seguir trabajando con la app por fuera.
@MainActor
private final class Awake {
  private var task = UIBackgroundTaskIdentifier.invalid

  func stay(seconds: UInt64) {
    task = UIApplication.shared.beginBackgroundTask(withName: "Boton del descanso") { self.finish() }
    Task { @MainActor in
      try? await Task.sleep(nanoseconds: seconds * 1_000_000_000)
      self.finish()
    }
  }

  /// Sin esto, si el iPhone da menos tiempo, cierra la app.
  private func finish() {
    guard task != .invalid else { return }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}

/// Pinta los dibujos de los widgets en la carpeta que comparten con la app.
public class WidgetArtModule: Module {
  /// Un dibujo que nadie pide hace este tiempo se borra.
  private static let keep: TimeInterval = 40 * 24 * 60 * 60

  private var buttons: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("GymWidgetArt")

    OnCreate {
      // Al tocar un botón de la tarjeta el iPhone despierta la app apenas un instante: se le piden unos segundos para
      // alcanzar a cambiar la cuenta y los avisos y, si queda poco, a poner roja la tarjeta. Da unos 30 como mucho. El
      // nombre es el de `expo-widgets`.
      self.buttons = NotificationCenter.default.addObserver(
        forName: Notification.Name("onExpoWidgetsUserInteraction"), object: nil, queue: .main
      ) { _ in
        NSLog("ExpoWidgets: botón tocado fuera de la app")
        MainActor.assumeIsolated { Awake().stay(seconds: 25) }
      }
    }

    OnDestroy {
      if let buttons = self.buttons { NotificationCenter.default.removeObserver(buttons) }
    }

    AsyncFunction("paint") { (folder: URL, json: String) in
      let files = FileManager.default
      let arts = try JSONDecoder().decode([Art].self, from: Data(json.utf8))
      for art in arts {
        let file = folder.appendingPathComponent(art.name)
        if files.fileExists(atPath: file.path) {
          try? files.setAttributes([.modificationDate: Date()], ofItemAtPath: file.path)
          continue
        }
        let format = UIGraphicsImageRendererFormat()
        format.scale = 3
        format.opaque = false
        let size = CGSize(width: art.width, height: art.height)
        let data = UIGraphicsImageRenderer(size: size, format: format).pngData { _ in
          art.layers.forEach { $0.draw(in: size) }
        }
        try data.write(to: file, options: .atomic)
      }
      let old = Date().addingTimeInterval(-Self.keep)
      let all = try? files.contentsOfDirectory(at: folder, includingPropertiesForKeys: [.contentModificationDateKey])
      for file in all ?? [] where file.pathExtension == "png" {
        let used = try? file.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate
        if let used, used < old { try? files.removeItem(at: file) }
      }
    }
  }
}
