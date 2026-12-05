package com.quillora;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.data.mongodb.MongoDatabaseFactory;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

@SpringBootApplication
@EnableMongoAuditing
public class QuilloraApplication {

    private static final Logger log = LoggerFactory.getLogger(QuilloraApplication.class);
    private static final String EXPECTED_DATABASE = "quillora";

    public static void main(String[] args) {
        SpringApplication.run(QuilloraApplication.class, args);
    }

    @Bean
    ApplicationRunner verifyMongoDatabaseName(ObjectProvider<MongoDatabaseFactory> factoryProvider) {
        return args -> {
            MongoDatabaseFactory factory = factoryProvider.getIfAvailable();
            if (factory == null) {
                return;
            }
            String dbName = factory.getMongoDatabase().getName();
            if (!EXPECTED_DATABASE.equals(dbName)) {
                throw new IllegalStateException(
                        "Expected MongoDB database '" + EXPECTED_DATABASE + "' but resolved '" + dbName + "'"
                );
            }
            log.info("Verified MongoDB database name: {}", dbName);
        };
    }
}
