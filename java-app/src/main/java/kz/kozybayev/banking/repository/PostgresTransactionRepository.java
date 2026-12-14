package kz.kozybayev.banking.repository;

import kz.kozybayev.banking.model.Transaction;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public class PostgresTransactionRepository implements TransactionRepository {
    private final Connection connection;

    public PostgresTransactionRepository(Connection connection) {
        this.connection = connection;
    }

    @Override
    public Transaction save(Transaction t) {
        String sql = """
            INSERT INTO transactions
                (id, transaction_type, amount, currency, status,
                 transaction_date, description, source_account, target_account)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setObject(1, UUID.fromString(t.getId()));
            ps.setString(2, t.getTransactionType());
            ps.setBigDecimal(3, t.getAmount());
            ps.setString(4, t.getCurrency());
            ps.setString(5, t.getStatus());
            ps.setTimestamp(6, Timestamp.valueOf(t.getTransactionDate()));
            ps.setString(7, t.getDescription());
            ps.setString(8, t.getSourceAccount());
            ps.setString(9, t.getTargetAccount());
            ps.executeUpdate();
            return t;
        } catch (SQLException e) {
            throw new RuntimeException("Save failed: " + e.getMessage(), e);
        }
    }

    @Override
    public Optional<Transaction> findById(String id) {
        String sql = "SELECT * FROM transactions WHERE id = ?";
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setObject(1, UUID.fromString(id));
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(mapRow(rs)) : Optional.empty();
            }
        } catch (SQLException e) {
            throw new RuntimeException("FindById failed: " + e.getMessage(), e);
        }
    }

    @Override
    public List<Transaction> findAll() {
        List<Transaction> list = new ArrayList<>();
        String sql = "SELECT * FROM transactions ORDER BY transaction_date DESC";
        try (Statement st = connection.createStatement();
             ResultSet rs = st.executeQuery(sql)) {
            while (rs.next()) list.add(mapRow(rs));
            return list;
        } catch (SQLException e) {
            throw new RuntimeException("FindAll failed: " + e.getMessage(), e);
        }
    }

    @Override
    public Transaction update(Transaction t) {
        String sql = """
            UPDATE transactions
               SET transaction_type=?, amount=?, currency=?, status=?,
                   transaction_date=?, description=?, source_account=?, target_account=?
             WHERE id=?
            """;
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setString(1, t.getTransactionType());
            ps.setBigDecimal(2, t.getAmount());
            ps.setString(3, t.getCurrency());
            ps.setString(4, t.getStatus());
            ps.setTimestamp(5, Timestamp.valueOf(t.getTransactionDate()));
            ps.setString(6, t.getDescription());
            ps.setString(7, t.getSourceAccount());
            ps.setString(8, t.getTargetAccount());
            ps.setObject(9, UUID.fromString(t.getId()));
            int rows = ps.executeUpdate();
            if (rows == 0) throw new IllegalStateException("Transaction not found: " + t.getId());
            return t;
        } catch (SQLException e) {
            throw new RuntimeException("Update failed: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean deleteById(String id) {
        String sql = "DELETE FROM transactions WHERE id = ?";
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setObject(1, UUID.fromString(id));
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new RuntimeException("Delete failed: " + e.getMessage(), e);
        }
    }

    @Override
    public void deleteAll() {
        try (Statement st = connection.createStatement()) {
            st.execute("DELETE FROM transactions");
        } catch (SQLException e) {
            throw new RuntimeException("DeleteAll failed: " + e.getMessage(), e);
        }
    }

    private Transaction mapRow(ResultSet rs) throws SQLException {
        return new Transaction(
                rs.getString("id"),
                rs.getString("transaction_type"),
                rs.getBigDecimal("amount"),
                rs.getString("currency"),
                rs.getString("status"),
                rs.getTimestamp("transaction_date").toLocalDateTime(),
                rs.getString("description"),
                rs.getString("source_account"),
                rs.getString("target_account")
        );
    }
}