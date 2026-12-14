package kz.kozybayev.banking.config;

import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoDatabase;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConfig {
    private static final String PG_URL = "jdbc:postgresql://localhost:5432/banking_db";
    private static final String PG_USER = "postgres";
    private static final String PG_PASSWORD = "1234";

    public static Connection getPostgresConnection() throws SQLException {
        return DriverManager.getConnection(PG_URL, PG_USER, PG_PASSWORD);
    }

    public static MongoDatabase getMongoDatabase() {
        var client = MongoClients.create("mongodb://localhost:27017");
        return client.getDatabase("banking_db");
    }
}