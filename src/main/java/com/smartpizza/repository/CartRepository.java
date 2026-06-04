package com.smartpizza.repository;

import com.smartpizza.entity.Cart;
import com.smartpizza.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CartRepository extends JpaRepository<Cart, Long> {

    @Query("SELECT c FROM Cart c LEFT JOIN FETCH c.cartItems ci LEFT JOIN FETCH ci.pizza WHERE c.user = :user")
    Optional<Cart> findByUser(@Param("user") User user);

    void deleteByUser(User user);
}
