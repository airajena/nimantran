package in.nimantran.ordering;

import in.nimantran.access.RateLimits;
import in.nimantran.access.Sessions;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
class OrderController {
    record PlacedOrder(String reference, long pricePaise, String currency) {}

    private final PlaceOrder placing;
    private final RateLimits limits;
    private final Sessions sessions;

    OrderController(PlaceOrder placing, RateLimits limits, Sessions sessions) {
        this.placing = placing;
        this.limits = limits;
        this.sessions = sessions;
    }

    /** The browser that places an order may see it from now on. The key is a random UUID that only this browser knows. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PlacedOrder place(@RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody PlaceOrder.NewOrder form, HttpServletRequest request, HttpServletResponse response) {
        limits.count("order-ip", request.getRemoteAddr(), 20, Duration.ofHours(1));
        OrderSummary order = placing.place(key, form);
        sessions.openOrder(order.id(), request, response);
        return new PlacedOrder(order.reference(), order.price().paise(), order.price().currency());
    }
}
