package com.cwa.Vicetmel.controller;

import com.cwa.Vicetmel.service.ProduitService;
import com.cwa.Vicetmel.dto.ProduitResponse;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@RequestMapping("/api/produits")
@RestController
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