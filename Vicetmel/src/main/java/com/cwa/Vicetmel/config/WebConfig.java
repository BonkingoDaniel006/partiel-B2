package com.cwa.Vicetmel.config;

import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String staticLocation = resolveDirectoryLocation("static");
        if (staticLocation != null) {
            registry.addResourceHandler("/static/**")
                .addResourceLocations(staticLocation);
        }

        String templatesLocation = resolveDirectoryLocation("templates");
        if (templatesLocation != null) {
            registry.addResourceHandler("/templates/**")
                .addResourceLocations(templatesLocation);
        }
    }

    public static Path resolveProjectDirectory(String folderName) {
        Path direct = Path.of(folderName).toAbsolutePath().normalize();
        if (Files.isDirectory(direct)) {
            return direct;
        }
        Path parent = Path.of("..", folderName).toAbsolutePath().normalize();
        if (Files.isDirectory(parent)) {
            return parent;
        }
        return null;
    }

    private static String resolveDirectoryLocation(String folderName) {
        Path resolved = resolveProjectDirectory(folderName);
        if (resolved == null) {
            return null;
        }
        return resolved.toUri().toString();
    }
}

