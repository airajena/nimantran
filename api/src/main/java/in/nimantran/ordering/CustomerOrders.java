package in.nimantran.ordering;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface CustomerOrders extends Repository<CustomerOrder, Long> {
    CustomerOrder saveAndFlush(CustomerOrder order);

    Optional<CustomerOrder> findByIdempotencyKey(UUID key);

    Optional<CustomerOrder> findByPublicId(UUID id);

    Optional<CustomerOrder> findByReference(String reference);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CustomerOrder o where o.publicId = :id")
    Optional<CustomerOrder> lock(UUID id);

    @Query("select o.publicId from CustomerOrder o where lower(o.email) = lower(:email) and o.status not in (in.nimantran.ordering.OrderStatus.EXPIRED, in.nimantran.ordering.OrderStatus.CANCELLED) order by o.id desc")
    List<UUID> idsByEmail(String email, Limit limit);

    @Query("select o.publicId from CustomerOrder o where o.status = in.nimantran.ordering.OrderStatus.AWAITING_PAYMENT and o.placedAt < :before order by o.id")
    List<UUID> unpaidSince(Instant before, Limit limit);

    @Query("select o from CustomerOrder o where o.detailsErasedAt is null and o.eventDate < :before order by o.id")
    List<CustomerOrder> weddingsBefore(LocalDate before, Limit limit);

    /** Orders with a due date come first, the nearest on top. */
    @Query("""
            select o from CustomerOrder o where o.status in :statuses
            and (coalesce(o.draftDue, :never) > :afterDue or (coalesce(o.draftDue, :never) = :afterDue and o.id > :afterId))
            order by coalesce(o.draftDue, :never), o.id""")
    List<CustomerOrder> queue(Collection<OrderStatus> statuses, LocalDate never, LocalDate afterDue, long afterId, Limit limit);
}
