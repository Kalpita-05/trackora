package com.trackora;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Main entry point for the Trackora Spring Boot backend application.
 * 
 * &#64;SpringBootApplication enables:
 * - &#64;Configuration: Tags the class as a source of bean definitions.
 * - &#64;EnableAutoConfiguration: Tells Spring Boot to configure beans based on classpath settings.
 * - &#64;ComponentScan: Tells Spring to scan the com.trackora package for components, services, and controllers.
 */
@SpringBootApplication
public class TrackoraApplication {

    public static void main(String[] args) {
        SpringApplication.run(TrackoraApplication.class, args);
    }
}
