// La copia automática: elige la carpeta en la lista del iPhone y mira que se guarde otra al salir de la app.
import XCTest

extension Recorrido {
  @objc @MainActor func test7Copia() throws {
    let app = launch()
    open("gym://avisos", app)
    let yes = app.buttons["Elegir carpeta"].firstMatch
    // Si hay un aviso más importante, este sale cerrado.
    if !yes.waitForExistence(timeout: 3) { tap(app, "¿Guardar una copia sola?") }
    sleep(1)
    // Si la prueba se repite, la carpeta ya quedó elegida y el aviso no sale: se sigue con lo demás.
    if yes.exists { chooseFolder(app, yes) } else { note("copia: FALTA «Elegir carpeta»") }

    // Una serie más y se sale: la copia tiene que quedar con la hora de después de salir.
    _ = launch()
    if let link = read("hoja.txt").first {
      open(link, app)
      // Las otras pruebas ya la dejaron con todas las series hechas.
      let save = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Guardar la serie'")).firstMatch
      if !save.waitForExistence(timeout: 2) { tap(app, "Agregar serie") }
      // La barra del descanso puede quedar encima del botón.
      _ = save.waitForExistence(timeout: 3)
      for _ in 1...4 where save.exists && !save.isHittable { app.swipeUp(velocity: .slow) }
      if save.exists && save.isHittable { save.tap() } else { note("copia: no se pudo guardar otra serie") }
      sleep(2)
    }
    XCUIDevice.shared.press(.home)
    note("copia: salió de la app")
    sleep(12)
    app.activate()
    open("gym://ajustes", app)
    for _ in 1...6 where !app.staticTexts["Copia de seguridad"].firstMatch.isHittable { app.swipeUp() }
    tap(app, "Copia de seguridad")
    sleep(2)
    shot("copia-5-ajustes", app)
    app.swipeUp()
    sleep(1)
    shot("copia-6-a-mano", app)
  }

  @MainActor private func chooseFolder(_ app: XCUIApplication, _ yes: XCUIElement) {
    shot("copia-1-pregunta", app)
    yes.tap()
    // Antes de la lista del iPhone va la pantalla que explica qué tocar, con un botón que se llama igual.
    sleep(2)
    shot("copia-1-pasos", app)
    let pick = app.buttons.matching(NSPredicate(format: "label == 'Elegir carpeta'")).allElementsBoundByIndex
    guard let go = pick.last(where: { $0.isHittable }) else { return note("copia: FALTAN los pasos de la carpeta") }
    go.tap()
    pickFolder(app)
    sleep(5)
    shot("copia-3-elegida", app)
    tap(app, "Con contraseña")
    sleep(2)
    shot("copia-4-clave")
  }

  /// La lista del iPhone abre en «Recientes»: hay que ir a «Explorar» y entrar a un lugar para poder tocar «Abrir».
  @MainActor private func pickFolder(_ app: XCUIApplication) {
    let browse = app.buttons.matching(NSPredicate(format: "label IN %@", ["Explorar", "Browse"])).firstMatch
    guard browse.waitForExistence(timeout: 20) else { return note("copia: FALTA «Explorar»") }
    // Los botones de arriba salen después que la lista.
    sleep(4)
    shot("copia-2-carpetas-1", app)
    browse.tap()
    sleep(3)
    shot("copia-2-carpetas-2", app)
    if choose(app, "la que abrió sola", gone: browse) { return }
    // La primera vez muestra los lugares; adentro, las carpetas. `run.sh` deja una, por si el lugar entero no se puede.
    for (n, name) in ["iPhone", "Copias"].enumerated() {
      guard let place = visible(app, name) else {
        note("copia: no se ve «\(name)»")
        continue
      }
      place.tap()
      sleep(3)
      shot("copia-2-carpetas-\(n + 3)", app)
      if choose(app, name, gone: browse) { return }
    }
    note("copia: FALTA elegir la carpeta")
  }

  @MainActor private func visible(_ app: XCUIApplication, _ name: String) -> XCUIElement? {
    let named = NSPredicate(format: "label ENDSWITH[c] %@ OR label BEGINSWITH[c] %@", name, name)
    for query in [app.cells, app.buttons, app.staticTexts] {
      if let found = query.matching(named).allElementsBoundByIndex.last(where: { $0.isHittable }) { return found }
    }
    return nil
  }

  /// Toca «Abrir». Verdadero si la lista se cerró, o sea, si esa carpeta sirvió.
  @MainActor private func choose(_ app: XCUIApplication, _ name: String, gone browse: XCUIElement) -> Bool {
    let open = app.buttons.matching(NSPredicate(format: "label IN %@", ["Abrir", "Open"])).allElementsBoundByIndex
    guard let button = open.last(where: { $0.isHittable && $0.isEnabled }) else {
      note("copia: en \(name) no se puede tocar «Abrir»")
      return false
    }
    button.tap()
    sleep(4)
    let closed = !browse.exists
    note("copia: «Abrir» en \(name): \(closed ? "elegida" : "sigue en la lista")")
    return closed
  }
}
