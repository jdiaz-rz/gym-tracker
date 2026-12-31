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
    shot("copia-1-pregunta", app)
    guard yes.exists else { return note("copia: FALTA «Elegir carpeta»") }
    yes.tap()
    sleep(5)
    shot("copia-2-carpetas", app)
    // Recién instalado puede abrir en la lista de lugares o ya adentro de uno.
    for _ in 1...2 where !choose(app) {
      let place = app.descendants(matching: .any)
        .matching(NSPredicate(format: "label ==[c] 'En mi iPhone' OR label ==[c] 'On My iPhone'")).allElementsBoundByIndex
        .last { $0.isHittable }
      guard let place else { break }
      place.tap()
      sleep(2)
    }
    sleep(5)
    shot("copia-3-elegida", app)
    tap(app, "Poner contraseña")
    sleep(2)
    shot("copia-4-clave")

    // Una serie más y se sale: la copia tiene que quedar con la hora de después de salir.
    _ = launch()
    if let link = read("hoja.txt").first {
      open(link, app)
      // Las otras pruebas ya la dejaron con todas las series hechas.
      let save = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Guardar la serie'")).firstMatch
      if !save.waitForExistence(timeout: 2) { tap(app, "Agregar serie") }
      tap(app, "Guardar la serie")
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
    app.swipeUp()
    sleep(1)
    shot("copia-5-ajustes", app)
  }

  /// El botón que usa la carpeta que está abierta.
  @MainActor private func choose(_ app: XCUIApplication) -> Bool {
    let named = NSPredicate(format: "label IN %@", ["Abrir", "Open", "OK", "Seleccionar"])
    let button = app.buttons.matching(named).allElementsBoundByIndex.last { $0.isHittable && $0.isEnabled }
    guard let button else { return false }
    button.tap()
    note("copia: carpeta elegida con «\(button.exists ? button.label : "Abrir")»")
    return true
  }
}
