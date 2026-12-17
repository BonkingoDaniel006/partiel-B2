
package com.cwa.Vicetmel.controller;


import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AccueilController {
    @GetMapping("/")
    public Map<String, String> accueil() {
        return Map.of("message", "Bienvenue dans l'API de vicetmel");
    }

    @GetMapping("/hello")
    public Map<String, String> hello() {
        return Map.of("message", "Hello, world!");
    }
}