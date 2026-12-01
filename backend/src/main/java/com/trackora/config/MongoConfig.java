package com.trackora.config;

import com.trackora.model.Role;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.ReadingConverter;
import org.springframework.data.convert.WritingConverter;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions;

import java.util.Arrays;

@Configuration
public class MongoConfig {

    @ReadingConverter
    public static class StringToRoleConverter implements Converter<String, Role> {
        @Override
        public Role convert(String source) {
            if (source == null || source.isBlank()) return null;
            try {
                return Role.valueOf(source.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                return null;
            }
        }
    }

    @WritingConverter
    public static class RoleToStringConverter implements Converter<Role, String> {
        @Override
        public String convert(Role source) {
            return source != null ? source.name() : null;
        }
    }

    @Bean
    public MongoCustomConversions customConversions() {
        return new MongoCustomConversions(Arrays.asList(
                new StringToRoleConverter(),
                new RoleToStringConverter()
        ));
    }
}
