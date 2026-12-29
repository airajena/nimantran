package in.nimantran.payment;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface PaymentRequests extends Repository<PaymentRequest, Long> {
    PaymentRequest saveAndFlush(PaymentRequest request);

    Optional<PaymentRequest> findByOrderPublicId(UUID orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PaymentRequest p where p.orderPublicId = :orderId")
    Optional<PaymentRequest> lockByOrder(UUID orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PaymentRequest p where p.razorpayOrderId = :gatewayOrderId")
    Optional<PaymentRequest> lockByGatewayOrder(String gatewayOrderId);

    @Query("select p from PaymentRequest p where p.status = in.nimantran.payment.PaymentRequest.Status.PENDING and p.razorpayOrderId is not null and p.createdAt between :from and :to order by p.lastCheckedAt nulls first, p.id")
    List<PaymentRequest> waiting(Instant from, Instant to, Limit limit);
}
