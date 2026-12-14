package kz.kozybayev.banking.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.Sorts;
import kz.kozybayev.banking.model.Transaction;
import org.bson.Document;

import java.math.BigDecimal;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Optional;

public class MongoTransactionRepository implements TransactionRepository {
    private final MongoCollection<Document> collection;

    public MongoTransactionRepository(MongoDatabase database) {
        this.collection = database.getCollection("transactions");
    }

    private Document toDocument(Transaction t) {
        return new Document("_id", t.getId())
                .append("transactionType", t.getTransactionType())
                .append("amount", new org.bson.types.Decimal128(t.getAmount()))
                .append("currency", t.getCurrency())
                .append("status", t.getStatus())
                .append("transactionDate", Date.from(t.getTransactionDate().atZone(ZoneId.systemDefault()).toInstant()))
                .append("description", t.getDescription())
                .append("sourceAccount", t.getSourceAccount())
                .append("targetAccount", t.getTargetAccount());
    }

    private Transaction fromDocument(Document d) {
        Object amt = d.get("amount");
        BigDecimal amount;
        if (amt instanceof org.bson.types.Decimal128 dec) {
            amount = dec.bigDecimalValue();
        } else if (amt instanceof Number n) {
            amount = BigDecimal.valueOf(n.doubleValue());
        } else {
            amount = BigDecimal.ZERO;
        }
        return new Transaction(
                d.getString("_id"),
                d.getString("transactionType"),
                amount,
                d.getString("currency"),
                d.getString("status"),
                d.getDate("transactionDate").toInstant().atZone(ZoneId.systemDefault()).toLocalDateTime(),
                d.getString("description"),
                d.getString("sourceAccount"),
                d.getString("targetAccount")
        );
    }

    @Override
    public Transaction save(Transaction t) {
        collection.insertOne(toDocument(t));
        return t;
    }

    @Override
    public Optional<Transaction> findById(String id) {
        Document d = collection.find(Filters.eq("_id", id)).first();
        return d == null ? Optional.empty() : Optional.of(fromDocument(d));
    }

    @Override
    public List<Transaction> findAll() {
        List<Transaction> result = new ArrayList<>();
        for (Document d : collection.find().sort(Sorts.descending("transactionDate"))) {
            result.add(fromDocument(d));
        }
        return result;
    }

    @Override
    public Transaction update(Transaction t) {
        collection.replaceOne(Filters.eq("_id", t.getId()), toDocument(t));
        return t;
    }

    @Override
    public boolean deleteById(String id) {
        return collection.deleteOne(Filters.eq("_id", id)).getDeletedCount() > 0;
    }

    @Override
    public void deleteAll() {
        collection.deleteMany(new Document());
    }
}