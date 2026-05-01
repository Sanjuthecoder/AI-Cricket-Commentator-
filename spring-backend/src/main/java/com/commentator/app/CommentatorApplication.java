package com.commentator.app;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CommentatorApplication {

	public static void main(String[] args) {
		// Try loading from current dir, then from spring-backend dir
		Dotenv dotenv = Dotenv.configure()
				.directory("./")
				.ignoreIfMissing()
				.load();
		
		if (dotenv.get("MONGODB_URI") == null) {
			dotenv = Dotenv.configure()
					.directory("./spring-backend")
					.ignoreIfMissing()
					.load();
		}

		dotenv.entries().forEach(entry -> {
			if (System.getProperty(entry.getKey()) == null) {
				System.setProperty(entry.getKey(), entry.getValue());
			}
		});

		// Fix for MongoDB DNS SRV timeout issues
		System.setProperty("sun.net.spi.nameservice.nameservers", "8.8.8.8");
		System.setProperty("sun.net.spi.nameservice.provider.1", "dns,sun");
		
		System.out.println("Connecting to MongoDB with URI: " + (System.getProperty("MONGODB_URI") != null ? "FOUND" : "NOT FOUND"));
		
		SpringApplication.run(CommentatorApplication.class, args);
	}
}
