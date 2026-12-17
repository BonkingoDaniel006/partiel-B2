package com.cwa.Vicetmel.controller;

import com.cwa.Vicetmel.config.WebConfig;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PageController {

    @GetMapping(value = "/index.html", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> indexHtml() {
        return serveTemplate("index.html");
    }

    @GetMapping(value = {"/boutique", "/boutique.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> boutique() {
        return serveTemplate("boutique.html");
    }

    @GetMapping(value = {"/atelier-entreprises", "/atelier&entreprise.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> ateliers() {
        return serveTemplate("atelier&entreprise.html");
    }

    @GetMapping(value = {"/notre-histoire", "/histoire", "/histoire.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> histoire() {
        return serveTemplate("histoire.html");
    }

    @GetMapping(value = {"/contact", "/contact.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> contact() {
        return serveTemplate("contact.html");
    }

    @GetMapping(value = {"/compte", "/compte.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> compte() {
        return serveTemplate("compte.html");
    }

    @GetMapping(value = {"/authentification", "/authentification.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> authentification() {
        return serveTemplate("authentification.html");
    }

    @GetMapping(value = {"/panier", "/panier.html"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> panier() {
        return serveTemplate("panier.html");
    }

    @GetMapping(
        value = {"/informations.html", "/livraison", "/faq", "/cgv", "/mentions-legales", "/confidentialite"},
        produces = MediaType.TEXT_HTML_VALUE
    )
    public ResponseEntity<String> informations() {
        return serveTemplate("informations.html");
    }

    private ResponseEntity<String> serveTemplate(String fileName) {
        Path templatesDir = WebConfig.resolveProjectDirectory("templates");
        if (templatesDir == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Page introuvable.");
        }
        Path file = templatesDir.resolve(fileName).normalize();
        if (!file.startsWith(templatesDir) || !Files.isRegularFile(file)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Page introuvable.");
        }
        try {
            String html = Files.readString(file, StandardCharsets.UTF_8);
            return ResponseEntity.ok()
                .contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8))
                .body(html);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur de lecture de la page.");
        }
    }
}
