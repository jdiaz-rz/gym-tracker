package expo.modules.passwordkey

import android.os.Build
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/** Convierte la contraseña de la copia en su llave, con la función de Android para eso (PBKDF2). */
class PasswordKeyModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GymPasswordKey")

    // Android 7 no la trae con SHA-256.
    Constant("available") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.O }

    AsyncFunction("derive") { password: String, salt: String, rounds: Int ->
      val spec = PBEKeySpec(password.toCharArray(), Base64.decode(salt, Base64.NO_WRAP), rounds, 256)
      try {
        SecretKeyFactory.getInstance("PBKDF2withHmacSHA256").generateSecret(spec).encoded
          .joinToString("") { "%02x".format(it) }
      } finally {
        spec.clearPassword()
      }
    }
  }
}
