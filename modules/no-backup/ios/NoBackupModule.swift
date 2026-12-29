import ExpoModulesCore

/// Marca una carpeta para que iOS no la lleve a la copia de iCloud ni a la del computador.
public class NoBackupModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GymNoBackup")

    AsyncFunction("exclude") { (folder: String) in
      var url = URL(fileURLWithPath: folder, isDirectory: true)
      try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
    }
  }
}
