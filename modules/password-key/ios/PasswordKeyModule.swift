import CommonCrypto
import ExpoModulesCore

/// Convierte la contraseña de la copia en su llave, con la función de Apple para eso (PBKDF2).
public class PasswordKeyModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GymPasswordKey")

    Constant("available") { true }

    AsyncFunction("derive") { (password: String, salt: String, rounds: Int) -> String in
      guard let saltData = Data(base64Encoded: salt), rounds > 0, rounds <= Int(UInt32.max) else {
        throw PasswordKeyException()
      }
      let saltBytes = [UInt8](saltData)
      var key = [UInt8](repeating: 0, count: 32)
      let status = CCKeyDerivationPBKDF(
        CCPBKDFAlgorithm(kCCPBKDF2),
        password,
        password.utf8.count,
        saltBytes,
        saltBytes.count,
        CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256),
        UInt32(rounds),
        &key,
        key.count
      )
      guard status == kCCSuccess else {
        throw PasswordKeyException()
      }
      return key.map { String(format: "%02x", $0) }.joined()
    }
  }
}

internal class PasswordKeyException: Exception {
  override var reason: String {
    "PBKDF2"
  }
}
