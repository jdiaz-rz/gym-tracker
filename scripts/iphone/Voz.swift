// La voz de las salidas: la muestra al prenderla y un kilómetro con la pantalla apagada. No se puede oír: queda en `voz.log`.
import XCTest

extension Recorrido {
  @objc @MainActor func test8Voz() throws {
    let app = launch()
    open("gym://grabar?deporte=running", app)
    tap(app, "Decirlo en voz alta")
    // Al prenderla dice un ejemplo.
    sleep(5)
    let voice = app.switches["Decirlo en voz alta"].firstMatch
    let state = voice.exists ? (voice.value as? String) ?? "?" : "FALTA"
    note("voz: el interruptor quedó en \(state) (1 es prendido)")
    shot("voz-1-prendida", app)
    tap(app, "Iniciar")
    sleep(3)
    allowLocation()
    walk(8, pace: 12)
    XCUIDevice.shared.press(.home)
    let locked = pressLock()
    note("voz: pantalla \(locked ? "apagada" : "prendida, no se pudo apagar")")
    // A 12 metros por segundo, el kilómetro se cumple antes de minuto y medio.
    walk(95, pace: 12)
    if locked { _ = pressLock() }
    sleep(1)
    shot("voz-2-un-kilometro")
    app.activate()
    sleep(3)
    shot("voz-3-al-volver", app)
    let finish = app.buttons["Terminar"].firstMatch
    guard finish.waitForExistence(timeout: 5) else { return note("voz: FALTA «Terminar»") }
    finish.press(forDuration: 1.6)
    sleep(4)
  }
}
