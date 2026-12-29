// Maneja Fortka en el iPhone simulado: anota una serie, graba una salida y recorre las pantallas, con una foto de cada
// paso. Nada detiene el recorrido: lo que no aparece queda dicho en `informe.txt` y se sigue con lo demás.
import XCTest

final class Recorrido: XCTestCase {
  let folder = ProcessInfo.processInfo.environment["FOTOS"] ?? NSTemporaryDirectory()
  let data = ProcessInfo.processInfo.environment["DATOS"] ?? ""

  override func setUpWithError() throws {
    continueAfterFailure = true
  }

  // MARK: Lo que se prueba

  /// Anota una serie y espera el aviso del descanso por fuera de la app.
  @MainActor func test1Serie() throws {
    let app = launch()
    shot("serie-1-abierta")
    guard let link = read("hoja.txt").first else { return note("serie: hoy no hay entreno") }
    open(link, app)
    shot("serie-2-hoja", app)
    let weight = app.textFields.firstMatch
    if weight.waitForExistence(timeout: 5) {
      weight.tap()
      sleep(2)
      shot("serie-3-teclado", app)
      tap(app, "Listo")
    } else {
      note("serie: FALTA el campo del peso")
    }
    tap(app, "Guardar la serie")
    sleep(2)
    shot("serie-4-guardada")
    allow(["Permitir", "Allow"], "avisos", seconds: 4)
    sleep(2)
    shot("serie-5-descanso", app)
    XCUIDevice.shared.press(.home)
    let notice = springboard.otherElements["NotificationShortLookView"].firstMatch
    if notice.waitForExistence(timeout: 45) {
      shot("serie-6-aviso")
      notice.tap()
      sleep(4)
      shot("serie-7-desde-el-aviso", app)
    } else {
      note("serie: FALTA el aviso del descanso")
      shot("serie-6-sin-aviso")
    }
  }

  /// Graba una salida con el GPS simulado: en la app, por fuera de ella y con la pantalla apagada.
  @MainActor func test2Salida() throws {
    let app = launch()
    open("gym://grabar?deporte=running", app)
    tap(app, "Iniciar")
    sleep(2)
    shot("salida-1-permiso")
    allowLocation()
    sleep(25)
    shot("salida-2-grabando", app)
    tap(app, "Ver el mapa en grande")
    sleep(6)
    shot("salida-3-mapa")
    open("gym://grabar?deporte=running", app)
    XCUIDevice.shared.press(.home)
    sleep(30)
    shot("salida-4-por-fuera")
    app.activate()
    sleep(3)
    shot("salida-5-al-volver", app)
    if pressLock() {
      sleep(40)
      _ = pressLock()
      sleep(1)
      shot("salida-6-bloqueado")
      app.activate()
      sleep(3)
    } else {
      note("salida: no se pudo apagar la pantalla")
    }
    shot("salida-7-tras-apagarla", app)
    let finish = app.buttons["Terminar"].firstMatch
    if finish.waitForExistence(timeout: 5) {
      finish.press(forDuration: 1.6)
      sleep(5)
      shot("salida-8-guardada", app)
      app.swipeUp()
      sleep(1)
      shot("salida-9-abajo")
    } else {
      note("salida: FALTA Terminar")
    }
  }

  /// Las fotos del cuerpo: su carpeta fuera de iCloud, y la cámara, que el simulador no tiene.
  @MainActor func test3Fotos() throws {
    let app = launch()
    open("gym://fotos", app)
    sleep(2)
    shot("fotos-1", app)
    app.swipeUp()
    shot("fotos-2")
  }

  /// Todas las pantallas de la lista: arriba y, si se puede, más abajo.
  @MainActor func test9Pantallas() throws {
    let app = launch()
    var scrolls = true
    for line in read("pantallas.txt") {
      let parts = line.components(separatedBy: "\t")
      guard parts.count == 2 else { continue }
      open(parts[1], app)
      shot(parts[0])
      if app.state != .runningForeground {
        note("\(parts[0]): SE CERRÓ")
        app.launch()
        sleep(6)
        continue
      }
      guard scrolls else { continue }
      let start = Date()
      app.swipeUp()
      shot(parts[0] + "-b")
      // Con algo que nunca se queda quieto, cada gesto espera un minuto: no vale la pena seguir bajando.
      if Date().timeIntervalSince(start) > 25 {
        note("\(parts[0]): el gesto tardó \(Int(Date().timeIntervalSince(start))) s, no se baja más")
        scrolls = false
      }
    }
  }

  // MARK: Ayudas

  @MainActor var springboard: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.springboard") }

  @MainActor func launch() -> XCUIApplication {
    let app = XCUIApplication(bundleIdentifier: "com.jdiazrz.gymtracker")
    app.launch()
    // La animación de entrada.
    sleep(7)
    allow(["Permitir", "Allow"], "avisos al abrir", seconds: 1)
    if app.state != .runningForeground { note("SE CERRÓ al abrir") }
    return app
  }

  /// Abre una pantalla por su dirección. La primera vez el iPhone puede preguntar si la abre con Fortka.
  @MainActor func open(_ link: String, _ app: XCUIApplication) {
    guard let url = URL(string: link) else { return note("dirección mala: \(link)") }
    XCUIDevice.shared.system.open(url)
    sleep(2)
    let ask = springboard.alerts.buttons.matching(NSPredicate(format: "label IN %@", ["Abrir", "Open"])).firstMatch
    if ask.exists { ask.tap() }
    sleep(2)
  }

  /// Toca lo que diga `text` o empiece así.
  @MainActor func tap(_ app: XCUIApplication, _ text: String) {
    let named = NSPredicate(format: "label ==[c] %@ OR label BEGINSWITH[c] %@", text, text)
    for query in [app.buttons, app.otherElements, app.staticTexts] {
      let found = query.matching(named).firstMatch
      if found.waitForExistence(timeout: 3) {
        found.tap()
        return
      }
    }
    note("FALTA «\(text)»")
  }

  @MainActor func allow(_ labels: [String], _ what: String, seconds: TimeInterval) {
    let button = springboard.alerts.buttons.matching(NSPredicate(format: "label IN %@", labels)).firstMatch
    if button.waitForExistence(timeout: seconds) {
      button.tap()
      note("permiso de \(what): dado")
    }
  }

  @MainActor func allowLocation() {
    // «Permitir al usar la app», «Permitir mientras se usa la app» o «Allow While Using App», según el idioma.
    let named = NSPredicate(format: "label CONTAINS[c] 'al usar' OR label CONTAINS[c] 'mientras' OR label CONTAINS[c] 'while using'")
    let button = springboard.alerts.buttons.matching(named).firstMatch
    if button.waitForExistence(timeout: 5) {
      button.tap()
      note("permiso de ubicación: dado")
    } else {
      note("FALTA el permiso de ubicación; en la pantalla: \(springboard.alerts.buttons.allElementsBoundByIndex.map { $0.label })")
    }
  }

  /// El botón de apagar la pantalla. Apple no lo ofrece para pruebas: si algún día lo quita, se sigue sin él.
  @MainActor func pressLock() -> Bool {
    let button = NSSelectorFromString("pressLockButton")
    guard XCUIDevice.shared.responds(to: button) else { return false }
    _ = XCUIDevice.shared.perform(button)
    return true
  }

  /// La foto; con `app`, también todo lo que dice la pantalla.
  @MainActor func shot(_ name: String, _ app: XCUIApplication? = nil) {
    let image = XCUIScreen.main.screenshot().pngRepresentation
    let file = URL(fileURLWithPath: folder).appendingPathComponent("\(name).png")
    do {
      try image.write(to: file)
      note("foto \(name)")
    } catch {
      note("no se pudo guardar \(name): \(error.localizedDescription)")
    }
    guard let app else { return }
    if app.state != .runningForeground { return note("\(name): la app no está al frente") }
    let text = file.deletingPathExtension().appendingPathExtension("txt")
    try? app.debugDescription.write(to: text, atomically: true, encoding: .utf8)
  }

  func read(_ name: String) -> [String] {
    let file = URL(fileURLWithPath: data).appendingPathComponent(name)
    let text = (try? String(contentsOf: file, encoding: .utf8)) ?? ""
    return text.split(whereSeparator: \.isNewline).map(String.init)
  }

  func note(_ text: String) {
    print("FORTKA \(text)")
    let file = URL(fileURLWithPath: folder).appendingPathComponent("informe.txt")
    let line = Data("\(Date().formatted(date: .omitted, time: .standard))  \(text)\n".utf8)
    if let handle = try? FileHandle(forWritingTo: file) {
      defer { try? handle.close() }
      _ = try? handle.seekToEnd()
      try? handle.write(contentsOf: line)
    } else {
      try? line.write(to: file)
    }
  }
}
