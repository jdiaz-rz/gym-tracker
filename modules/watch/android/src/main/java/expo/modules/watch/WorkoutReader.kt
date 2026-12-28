package expo.modules.watch

import android.content.Context
import android.health.connect.HealthConnectException
import android.health.connect.HealthConnectManager
import android.health.connect.ReadRecordsRequestUsingFilters
import android.health.connect.ReadRecordsResponse
import android.health.connect.TimeInstantRangeFilter
import android.health.connect.datatypes.DataOrigin
import android.health.connect.datatypes.DistanceRecord
import android.health.connect.datatypes.ExerciseSessionRecord
import android.health.connect.datatypes.HeartRateRecord
import android.health.connect.datatypes.IntervalRecord
import android.health.connect.datatypes.Record
import android.health.connect.datatypes.StepsRecord
import android.health.connect.datatypes.TotalCaloriesBurnedRecord
import android.os.Build
import android.os.OutcomeReceiver
import androidx.annotation.RequiresApi
import kotlinx.coroutines.suspendCancellableCoroutine
import java.time.Duration
import java.time.Instant
import java.util.concurrent.Executors
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/** Los entrenos de Health Connect con lo que midió la misma app en ese rato. El pulso sale de aquí ya resumido. */
@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal class WorkoutReader(context: Context, private val granted: Set<String>) {
  private val health = context.getSystemService(HealthConnectManager::class.java)

  suspend fun read(from: Long, to: Long): List<Map<String, Any?>> {
    if ("entrenos" !in granted) return emptyList()
    val between = Instant.ofEpochMilli(from) to Instant.ofEpochMilli(to)
    return all(ExerciseSessionRecord::class.java, between.first, between.second).map { workout(it) }
  }

  private suspend fun workout(session: ExerciseSessionRecord): Map<String, Any?> {
    val beats = during("pulso", HeartRateRecord::class.java, session)
      .flatMap { it.samples }
      .filter { it.time >= session.startTime && it.time <= session.endTime }
      .map { it.beatsPerMinute }
    return mapOf(
      "id" to session.metadata.id,
      "origin" to (session.metadata.dataOrigin.packageName ?: ""),
      "type" to session.exerciseType,
      "startedAt" to session.startTime.toEpochMilli().toDouble(),
      "endedAt" to session.endTime.toEpochMilli().toDouble(),
      "hasRoute" to session.hasRoute(),
      "avgBpm" to beats.takeIf { it.isNotEmpty() }?.average(),
      "maxBpm" to beats.maxOrNull()?.toDouble(),
      // Android las guarda en calorías, no en kilocalorías.
      "kcal" to during("calorias", TotalCaloriesBurnedRecord::class.java, session)
        .map { it.part(it.energy.inCalories / 1000) },
      "distance" to during("distancia", DistanceRecord::class.java, session).map { it.part(it.distance.inMeters) },
      "steps" to during("pasos", StepsRecord::class.java, session).map { it.part(it.count.toDouble()) }
    )
  }

  /** Desde cuándo, hasta cuándo y cuánto. */
  private fun IntervalRecord.part(value: Double) =
    listOf(startTime.toEpochMilli().toDouble(), endTime.toEpochMilli().toDouble(), value)

  /** Lo que tocó el rato del entreno. Android busca por el comienzo, y un registro pudo empezar un poco antes. */
  private suspend fun <T : IntervalRecord> during(permission: String, type: Class<T>, session: ExerciseSessionRecord) =
    if (permission !in granted) emptyList()
    else all(type, session.startTime.minus(MARGIN), session.endTime, session.metadata.dataOrigin)
      .filter { it.endTime > session.startTime && it.startTime < session.endTime }

  private suspend fun <T : Record> all(type: Class<T>, from: Instant, to: Instant, origin: DataOrigin? = null): List<T> {
    val found = mutableListOf<T>()
    var page = -1L
    do {
      val request = ReadRecordsRequestUsingFilters.Builder(type)
        .setTimeRangeFilter(TimeInstantRangeFilter.Builder().setStartTime(from).setEndTime(to).build())
        .setPageSize(PAGE)
      if (origin != null) request.addDataOrigins(origin)
      // Con una página, el orden ya va en ella.
      if (page == -1L) request.setAscending(true) else request.setPageToken(page)
      val response = read(request.build())
      found += response.records
      page = response.nextPageToken
    } while (page != -1L)
    return found
  }

  private suspend fun <T : Record> read(request: ReadRecordsRequestUsingFilters<T>): ReadRecordsResponse<T> =
    suspendCancellableCoroutine { waiting ->
      health.readRecords(
        request,
        EXECUTOR,
        object : OutcomeReceiver<ReadRecordsResponse<T>, HealthConnectException> {
          override fun onResult(result: ReadRecordsResponse<T>) = waiting.resume(result)
          override fun onError(error: HealthConnectException) = waiting.resumeWithException(error)
        }
      )
    }

  private companion object {
    const val PAGE = 1000
    val MARGIN: Duration = Duration.ofMinutes(30)
    val EXECUTOR = Executors.newSingleThreadExecutor()
  }
}
