package com.example.enterprisehub.repository;

import com.example.enterprisehub.entity.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class UserRepositoryTest {

    @Autowired
    private UserRepository userRepository;

    @Test
    @DisplayName("Should save and find user by username")
    void saveAndFindByUsername() {
        User user = User.builder()
                .username("test_user")
                .email("test@example.com")
                .password("secret123")
                .firstName("Test")
                .lastName("User")
                .enabled(true)
                .build();

        userRepository.save(user);

        Optional<User> found = userRepository.findByUsername("test_user");
        assertTrue(found.isPresent());
        assertEquals("test@example.com", found.get().getEmail());
    }
}
