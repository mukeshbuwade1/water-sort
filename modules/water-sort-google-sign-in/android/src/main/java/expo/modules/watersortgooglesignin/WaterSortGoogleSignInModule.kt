package expo.modules.watersortgooglesignin

import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.Credential
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialInterruptedException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Sign in with Google through Android Credential Manager, for Firebase Auth in JavaScript. It only
 * returns the Google ID token: never the email, name, photo or account id. Nothing here logs, and
 * no exception message carries any part of the credential.
 */
class WaterSortGoogleSignInModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WaterSortGoogleSignIn")

    AsyncFunction("getGoogleIdToken") Coroutine { webClientId: String ->
      getGoogleIdToken(webClientId)
    }

    AsyncFunction("clearCredentialState") Coroutine { ->
      clearCredentialState()
    }
  }

  /** Shows the Sign in with Google sheet (the button flow) and returns the Google ID token. */
  private suspend fun getGoogleIdToken(webClientId: String): String {
    val activity = appContext.currentActivity
      ?: throw codedError("ERR_NO_ACTIVITY", "There is no activity to show Google sign-in from.")
    val option = GetSignInWithGoogleOption.Builder(webClientId).build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    val credential = try {
      withContext(Dispatchers.Main) {
        CredentialManager.create(activity).getCredential(activity, request).credential
      }
    } catch (e: GetCredentialCancellationException) {
      throw codedError("ERR_CANCELLED", "Google sign-in was cancelled.")
    } catch (e: NoCredentialException) {
      throw codedError("ERR_NO_CREDENTIAL", "No Google account is available.")
    } catch (e: GetCredentialInterruptedException) {
      throw codedError("ERR_INTERRUPTED", "Google sign-in was interrupted.")
    } catch (e: GetCredentialProviderConfigurationException) {
      throw codedError("ERR_PROVIDER_CONFIG", "Credential Manager is not set up on this device.")
    } catch (e: GetCredentialException) {
      throw codedError("ERR_GET_CREDENTIAL", "Google sign-in failed.")
    }
    return googleIdToken(credential)
  }

  private fun googleIdToken(credential: Credential): String {
    if (
      credential !is CustomCredential ||
      credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
    ) {
      throw unexpectedCredential()
    }
    return try {
      GoogleIdTokenCredential.createFrom(credential.data).idToken
    } catch (e: GoogleIdTokenParsingException) {
      throw unexpectedCredential()
    }
  }

  /** Clears Credential Manager's sign-in state, so the next sign-in asks for an account again. */
  private suspend fun clearCredentialState() {
    try {
      val context = appContext.reactContext ?: throw IllegalStateException()
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      throw codedError("ERR_CLEAR_STATE", "Could not clear the Google sign-in state.")
    }
  }

  private fun unexpectedCredential(): CodedException =
    codedError("ERR_UNEXPECTED_CREDENTIAL", "Google sign-in returned an unexpected credential.")

  /** A coded error with a fixed message and no cause, so nothing from the system is passed on. */
  private fun codedError(code: String, message: String): CodedException =
    CodedException(code, message, null)
}
