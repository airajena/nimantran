package in.nimantran.catalog;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/catalog")
class CatalogueController {
    record CatalogueView(List<ProductView> products, List<Catalogue.Design> designs) {}

    record ProductView(String slug, String name, long pricePaise, String currency, int draftWorkingDays, int changeRounds) {}

    private final Catalogue catalogue;

    CatalogueController(Catalogue catalogue) {
        this.catalogue = catalogue;
    }

    @GetMapping
    CatalogueView all() {
        return new CatalogueView(catalogue.products().stream().map(p -> new ProductView(p.slug(), p.name(), p.price().paise(), p.price().currency(), p.draftWorkingDays(), p.changeRounds())).toList(), catalogue.designs());
    }
}
