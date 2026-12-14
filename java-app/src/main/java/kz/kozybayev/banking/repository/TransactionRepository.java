package kz.kozybayev.banking.repository;

import kz.kozybayev.banking.model.Transaction;

import java.util.List;
import java.util.Optional;

public interface TransactionRepository {
    Transaction save(Transaction transaction);
    Optional<Transaction> findById(String id);
    List<Transaction> findAll();
    Transaction update(Transaction transaction);
    boolean deleteById(String id);
    void deleteAll();
}