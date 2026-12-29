package in.nimantran.access;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.util.Optional;
import java.util.UUID;

interface StaffMembers extends Repository<StaffMember, Long> {
    /** Locked, so parallel guesses are counted one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from StaffMember s where lower(s.email) = lower(:email)")
    Optional<StaffMember> lockByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from StaffMember s where s.publicId = :id")
    Optional<StaffMember> lockByPublicId(UUID id);

    boolean existsByRole(StaffRole role);

    StaffMember save(StaffMember member);
}
