import ExpoModulesCore
import os
import UIKit

/// Que lo que hay en pantalla no salga en capturas ni en grabaciones de la pantalla.
public class PrivateScreenModule: Module {
  private var cover: SecureCover?
  private let log = Logger(subsystem: "fortka", category: "privada")

  public func definition() -> ModuleDefinition {
    Name("GymPrivateScreen")

    AsyncFunction("hide") { (on: Bool) in
      if !on {
        if self.cover != nil { self.log.notice("Fortka privada: ya sale") }
        self.cover?.remove()
        self.cover = nil
        return
      }
      guard let window = SceneGeometry.keyWindow() else { throw NoCoverException() }
      if self.cover?.window === window { return }
      guard let next = SecureCover(window) else { throw NoCoverException() }
      self.cover?.remove()
      self.cover = next
      self.log.notice("Fortka privada: no sale")
    }.runOnQueue(.main)

    OnDestroy {
      let cover = self.cover
      self.cover = nil
      DispatchQueue.main.async { cover?.remove() }
    }
  }
}

internal final class NoCoverException: Exception, @unchecked Sendable {
  override var reason: String { "No se pudo proteger la pantalla" }
}

/// iPhone no deja bloquear las capturas, pero sí saca vacío lo que hay dentro de un cuadro de contraseña: la ventana se
/// pone ahí y se devuelve a su sitio al quitarlo. Es lo mismo que hace `expo-screen-capture`. Todo va por el hilo principal.
private final class SecureCover {
  private let field = UITextField()
  private let parent: CALayer
  private(set) weak var window: UIWindow?

  /// Nulo si no se pudo, y entonces no se movió nada.
  init?(_ window: UIWindow) {
    guard let parent = window.layer.superlayer else { return nil }
    self.parent = parent
    self.window = window
    field.isSecureTextEntry = true
    field.isUserInteractionEnabled = false
    field.backgroundColor = .clear
    field.frame = window.bounds
    // En el mismo puesto que tenía la ventana: si quedara encima de todo, taparía el teclado.
    parent.insertSublayer(field.layer, above: window.layer)
    guard let secure = field.layer.sublayers?.first else {
      field.layer.removeFromSuperlayer()
      return nil
    }
    SecureCover.still { secure.addSublayer(window.layer) }
  }

  func remove() {
    SecureCover.still {
      if let window { parent.insertSublayer(window.layer, above: field.layer) }
      field.layer.removeFromSuperlayer()
    }
  }

  /// Sin la animación que iPhone le pone a cada cambio: se vería un parpadeo.
  private static func still(_ change: () -> Void) {
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    change()
    CATransaction.commit()
  }
}
