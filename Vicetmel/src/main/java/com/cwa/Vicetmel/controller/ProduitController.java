package com.cwa.Vicetmel.controller;

import com.cwa.Vicetmel.service.ProduitService;
import com.cwa.Vicetmel.dto.ProduitResponse;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.CrossOrigin;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@RequestMapping("/api/produits")
@RestController
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*"})
public class ProduitController {

    private final ProduitService service;

    public ProduitController(ProduitService service) {
        this.service = service;
    }
    @GetMapping
    public List<ProduitResponse> lister() {
        return service.lister();
    }

    @GetMapping("/aleatoires")
    public List<ProduitResponse> aleatoires() {
        return service.listerAleatoires();
    }

    @GetMapping("/{id}")
    public ProduitResponse trouver(@PathVariable Long id) {
        return service.trouver(id);
    }
}