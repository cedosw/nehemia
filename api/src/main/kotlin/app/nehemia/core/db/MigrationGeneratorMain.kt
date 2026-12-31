package app.nehemia.core.db

import app.nehemia.availability.AvailabilityRequestCommentTable
import app.nehemia.availability.AvailabilityRequestEventTable
import app.nehemia.availability.AvailabilityRequestTable
import app.nehemia.availability.AvailabilityTable
import app.nehemia.calendar.CalendarSubscriptionTable
import app.nehemia.event.EventAssignmentTable
import app.nehemia.event.EventTable
import app.nehemia.event.EventTypeTable
import app.nehemia.media.MediaAssetTable
import app.nehemia.ministry.MinistryTable
import app.nehemia.ministry.RoleTable
import app.nehemia.person.AddressTable
import app.nehemia.person.PersonRoleTable
import app.nehemia.person.PersonTable
import app.nehemia.song.SongAssetTable
import app.nehemia.song.SongTable
import app.nehemia.song.omr.OmrJobTable
import app.nehemia.user.AdministrationPermissionTable
import app.nehemia.user.PersonalLinkTable
import app.nehemia.user.PlanningPermissionTable
import app.nehemia.user.UserTable
import io.ktor.server.engine.*
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.migration.jdbc.MigrationUtils
import org.slf4j.LoggerFactory
import java.io.File
import kotlin.system.exitProcess

fun main(args: Array<String>) {
    val commandLineConfig = CommandLineConfig(args)
    val applicationConfig = commandLineConfig.environment.config.config("nehemia")
    val logger = LoggerFactory.getLogger("MigrationGenerator")

    val databaseConfig = DatabaseConfig.extractFromApplicationConfig(applicationConfig)

    Database.connect(
        databaseConfig.databaseUrl,
        driver = "org.postgresql.Driver",
        user = databaseConfig.databaseUser,
        password = databaseConfig.databasePassword,
    )

    val (newVersion, sqlContent) = transaction {
        val flyway = Flyway
            .configure()
            .dataSource(databaseConfig.databaseUrl, databaseConfig.databaseUser, databaseConfig.databasePassword)
            .load()

        val maxVersion = flyway.info().current().version.version.toInt()

        logger.info("Current max migration version is $maxVersion.")

        val statements = MigrationUtils.statementsRequiredForDatabaseMigration(
            AddressTable,
            AdministrationPermissionTable,
            MinistryTable,
            AvailabilityRequestCommentTable,
            AvailabilityRequestEventTable,
            AvailabilityRequestTable,
            AvailabilityTable,
            CalendarSubscriptionTable,
            EventTypeTable,
            EventTable,
            EventAssignmentTable,
            MediaAssetTable,
            OmrJobTable,
            PersonRoleTable,
            PersonTable,
            PersonalLinkTable,
            RoleTable,
            SongTable,
            SongAssetTable,
            PlanningPermissionTable,
            UserTable,
        )

        if (statements.isEmpty()) {
            logger.info("Your database schema is already up to date.")
            exitProcess(0)
        }

        logger.info("Found ${statements.size} differences in database schema.")
        val newVersion = maxVersion + 1
        logger.info("Creating new migration file V${newVersion}_migration.sql")

        val sqlContent = buildString {
            statements.forEach { append("$it; \n\n") }
        }

        return@transaction Pair(newVersion, sqlContent)
    }

    File("src/main/resources/db/migration/V${newVersion}__migration.sql").writeText(sqlContent)

    logger.info(
        "A new migration was successfully created. " +
            "Please rename it (keep the version of course) to reflect the actual changes.",
    )

    exitProcess(0)
}
