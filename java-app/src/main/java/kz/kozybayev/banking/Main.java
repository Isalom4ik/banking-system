package kz.kozybayev.banking;

import kz.kozybayev.banking.config.DatabaseConfig;
import kz.kozybayev.banking.model.Transaction;
import kz.kozybayev.banking.repository.MongoTransactionRepository;
import kz.kozybayev.banking.repository.PostgresTransactionRepository;
import kz.kozybayev.banking.repository.TransactionRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class Main {
    public static void main(String[] args) {
        String dbType = "postgres";

        TransactionRepository repo = createRepository(dbType);
        System.out.println("=== DB: " + dbType.toUpperCase() + " ===");

        Transaction t = new Transaction(
                UUID.randomUUID().toString(),
                "TRANSFER",
                new BigDecimal("5000.00"),
                "KZT",
                "COMPLETED",
                LocalDateTime.now(),
                "Test transaction",
                "KZ111",
                "KZ222"
        );

        repo.save(t);
        System.out.println("[CREATE] " + t);

        System.out.println("[READ ALL] count = " + repo.findAll().size());
        repo.findAll().forEach(x -> System.out.println("  " + x));

        repo.deleteById(t.getId());
        System.out.println("[DELETE] left = " + repo.findAll().size());
    }

    private static TransactionRepository createRepository(String type) {
        try {
            if ("mongo".equalsIgnoreCase(type)) {
                return new MongoTransactionRepository(DatabaseConfig.getMongoDatabase());
            }
            return new PostgresTransactionRepository(DatabaseConfig.getPostgresConnection());
        } catch (Exception e) {
            throw new RuntimeException("DB connection failed: " + e.getMessage(), e);
        }
    }
}