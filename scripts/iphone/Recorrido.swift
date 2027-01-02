// Maneja Fortka en el iPhone simulado: anota una serie, graba una salida y recorre las pantallas, con una foto de cada
// paso. Nada detiene el recorrido: lo que no aparece queda dicho en `informe.txt` y se sigue con lo demás.
import CoreLocation
import XCTest

final class Recorrido: XCTestCase {
  let folder = ProcessInfo.processInfo.environment["FOTOS"] ?? NSTemporaryDirectory()
  let data = ProcessInfo.processInfo.environment["DATOS"] ?? ""
  /// Desde cuándo camina, para saber por dónde va.
  lazy var began = Date()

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
    // Menos que el descanso: el iPhone esconde el aviso a los 5 segundos y hay que alcanzar a tocarlo.
    outside("serie-6-por-fuera", seconds: 23)
    // El toque va donde sale el aviso: buscarlo por su nombre demora al iPhone y hace que llegue tarde.
    springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.1)).tap()
    sleep(4)
    shot("serie-7-desde-el-aviso", app)
    if app.state != .runningForeground { app.activate() }
    // Otra vez, ya con el permiso dado.
    tap(app, "Guardar la serie")
    outside("serie-8-segunda")
  }

  /// Graba una salida con el GPS simulado: en la app, por fuera de ella y con la pantalla apagada.
  @MainActor func test2Salida() throws {
    let app = launch()
    open("gym://grabar?deporte=running", app)
    tap(app, "Iniciar")
    sleep(2)
    shot("salida-1-permiso")
    allowLocation()
    walk(25)
    shot("salida-2-grabando", app)
    tap(app, "Ver el mapa en grande")
    walk(6)
    shot("salida-3-mapa")
    open("gym://grabar?deporte=running", app)
    XCUIDevice.shared.press(.home)
    walk(30)
    shot("salida-4-por-fuera")
    app.activate()
    sleep(3)
    shot("salida-5-al-volver", app)
    if pressLock() {
      walk(40)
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
      let discard = app.buttons["Descartar esta salida"].firstMatch
      if discard.exists {
        note("salida: el GPS no midió nada")
        discard.tap()
        sleep(2)
      }
      open("gym://grabar?deporte=running", app)
      walk(8)
      shot("salida-10-senal", app)
    } else {
      note("salida: FALTA Terminar")
    }
  }

  /// El descanso en el widget, en la isla abierta y en la pantalla bloqueada.
  @MainActor func test6Bloqueado() throws {
    let app = launch()
    guard let link = read("hoja.txt").first else { return note("descanso: hoy no hay entreno") }
    open(link, app)
    tap(app, "Guardar la serie")
    let began = Date()
    // El descanso queda de 90 segundos: el iPhone puede demorarse en entregar el toque de un botón.
    for _ in 0..<4 { tap(app, "Sumar 15 segundos") }
    shot("isla-0-descanso-largo", app)
    /// Espera hasta tantos segundos después de guardar la serie.
    func until(_ seconds: TimeInterval) {
      let left = seconds - Date().timeIntervalSince(began)
      if left > 0 { Thread.sleep(forTimeInterval: left) }
    }
    sleep(1)
    XCUIDevice.shared.press(.home)
    until(20)
    springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.035)).press(forDuration: 1.2)
    sleep(1)
    shot("isla-1-abierta")
    // Con quince segundos más, el descanso se acaba a los 105 de guardar la serie. La cuenta de las fotos dice cuánto se
    // demora en cambiar.
    if !press(["+15 s"], "isla") { look("isla-2-boton") }
    note("isla: tocado")
    for n in 1...8 {
      shot("isla-2-quince-mas-\(n)")
      // Con la isla abierta el iPhone no alcanzó a dibujar el cambio (más de 10 segundos): se cierra, por si es eso.
      if n == 1 { XCUIDevice.shared.press(.home) }
      sleep(3)
    }
    XCUIDevice.shared.press(.home)
    guard pressLock() else { return note("descanso: no se pudo apagar la pantalla") }
    sleep(1)
    _ = pressLock()
    until(75)
    shot("bloqueado-1-descanso")
    // La tarjeta se pone roja cuando el iPhone quiera: por eso dos fotos.
    for seconds in [125, 180] {
      until(TimeInterval(seconds) - 3)
      _ = pressLock()
      sleep(1)
      _ = pressLock()
      until(TimeInterval(seconds))
      shot("bloqueado-2-a-los-\(seconds)")
    }
    app.activate()
    sleep(3)
    XCUIDevice.shared.press(.home)
    sleep(4)
    shot("widget-7-despues")
  }

  /// Pone los widgets junto al icono: así salen en todo lo que se ve por fuera de la app.
  @MainActor func test0Widget() throws {
    _ = launch()
    // El widget se escribe a los segundos de abrir la app, y otra vez al salir.
    sleep(6)
    XCUIDevice.shared.press(.home)
    sleep(3)
    // En la lista van uno por página: Hoy en sus tres tamaños, Tu semana en dos y Tu salida en dos.
    addWidget("pequeno", page: 0)
    addWidget("mediano", page: 1)
    addWidget("semana", page: 4, seeUntil: 6)
    sleep(3)
    shot("widget-5-puestos")
  }

  /// Las fotos del cuerpo: se desbloquean con una cara simulada y su carpeta queda fuera de iCloud.
  @MainActor func test3Fotos() throws {
    let app = launch()
    open("gym://fotos", app)
    sleep(2)
    shot("fotos-1", app)
    tap(app, "Desbloquear")
    allow(["Permitir", "Allow", "OK", "Aceptar"], "Face ID", seconds: 5)
    // `run.sh` lo ve y le muestra al iPhone la cara correcta.
    FileManager.default.createFile(atPath: "\(folder)/cara.pedir", contents: nil)
    sleep(9)
    shot("fotos-2-abierta", app)
    // Las apps abiertas: ahí las fotos tienen que salir tapadas.
    let bottom = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.995))
    let middle = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    bottom.press(forDuration: 0.1, thenDragTo: middle, withVelocity: .slow, thenHoldForDuration: 1.5)
    sleep(2)
    shot("fotos-3-apps-abiertas")
    // Al salir de las fotos la app tiene que verse y responder como siempre: la ventana volvió a su sitio.
    app.activate()
    open("gym://ajustes", app)
    sleep(2)
    shot("fotos-4-otra-pantalla", app)
    app.swipeUp()
    sleep(1)
    shot("fotos-5-responde", app)
  }

  /// Los dibujos en 3D: en el iPhone simulado tardan, y en el recorrido no alcanzan a salir.
  @MainActor func test4Dibujos() throws {
    let app = launch()
    for page in ["progreso-cuerpo", "ejercicio", "dibujo", "anio"] {
      guard let line = read("pantallas.txt").first(where: { $0.contains("-\(page)\t") }) else { continue }
      open(line.components(separatedBy: "\t")[1], app)
      sleep(15)
      shot("3d-\(page)")
      guard page == "ejercicio" else { continue }
      app.swipeUp()
      sleep(3)
      shot("3d-ejercicio-b")
      tap(app, "Ver movimiento")
      sleep(3)
      shot("3d-ejercicio-c")
    }
  }

  /// Todas las pantallas de la lista: arriba y, si se puede, más abajo.
  @MainActor func test9Pantallas() throws {
    let app = launch()
    var scrolls = true
    for (i, line) in read("pantallas.txt").enumerated() {
      // Cada pantalla queda encima de la anterior: de a ratos se empieza de nuevo.
      if i > 0 && i % 12 == 0 { _ = launch() }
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

  /// El teclado, con el tema de la app distinto al del iPhone.
  @MainActor func test5Teclado() throws {
    let app = launch()
    guard let link = read("hoja.txt").first else { return }
    open(link, app)
    app.textFields.firstMatch.tap()
    sleep(2)
    shot("teclado")
  }

  // MARK: Ayudas

  /// Sale de la app con un descanso de 30 segundos recién empezado, hasta que se acaba: una foto cada 2 segundos.
  @MainActor func outside(_ name: String, seconds: TimeInterval = 29) {
    XCUIDevice.shared.press(.home)
    let began = Date()
    note("\(name): sale de la app")
    var n = 0
    while Date().timeIntervalSince(began) < seconds {
      sleep(2)
      n += 1
      shot("\(name)-\(n)")
    }
  }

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

  /// Camina `seconds` segundos por el parque, a `pace` metros por segundo, con una ubicación cada segundo.
  @MainActor func walk(_ seconds: Int, pace: Double = 4) {
    let corners = read("camino.txt").map { $0.split(separator: ",").compactMap { Double($0) } }.filter { $0.count == 2 }
    let until = Date().addingTimeInterval(TimeInterval(seconds))
    while Date() < until {
      var left = Date().timeIntervalSince(began) * pace
      for (a, b) in zip(corners, corners.dropFirst()) where a != b {
        let length = CLLocation(latitude: a[0], longitude: a[1]).distance(from: CLLocation(latitude: b[0], longitude: b[1]))
        if left <= length {
          let part = left / length
          let lat = a[0] + (b[0] - a[0]) * part
          let lon = a[1] + (b[1] - a[1]) * part
          let here = CLLocationCoordinate2D(latitude: lat, longitude: lon)
          let fix = CLLocation(
            coordinate: here, altitude: 20, horizontalAccuracy: 5, verticalAccuracy: 5, course: 0, speed: pace, timestamp: Date())
          XCUIDevice.shared.location = XCUILocation(location: fix)
          break
        }
        left -= length
      }
      sleep(1)
    }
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
    for query in [app.buttons, app.switches, app.otherElements, app.staticTexts] {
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
