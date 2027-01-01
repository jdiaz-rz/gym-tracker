package expo.modules.googlesignin

import android.content.MutableContextWrapper
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** La ventana de Google para elegir la cuenta con la que se entra. */
class GoogleSignInModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GymGoogleSignIn")

    AsyncFunction("ask") Coroutine { clientId: String, nonce: String ->
      val activity = appContext.throwingActivity
      val option = GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build()
      val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
      // Con la pantalla envuelta no se queda en la memoria si el celular gira con la ventana abierta.
      val wrapper = MutableContextWrapper(activity)
      return@Coroutine try {
        val credential = CredentialManager.create(activity).getCredential(wrapper, request).credential
        if (credential is CustomCredential && credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL)
          mapOf("token" to GoogleIdTokenCredential.createFrom(credential.data).idToken)
        else problem("otro")
      } catch (e: GetCredentialCancellationException) {
        // Google también dice «cancelado» cuando la firma de la app no es la registrada: eso no lo cerró la persona.
        if (e.message?.contains("reauth", ignoreCase = true) == true) problem("otro") else null
      } catch (e: NoCredentialException) {
        problem("sin-cuenta")
      } catch (e: GetCredentialProviderConfigurationException) {
        problem("sin-servicios")
      } catch (e: GetCredentialException) {
        problem("otro")
      } catch (e: GoogleIdTokenParsingException) {
        problem("otro")
      }
    }

    AsyncFunction("forget") Coroutine { ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    }
  }

  private fun problem(why: String) = mapOf("problem" to why)
}
