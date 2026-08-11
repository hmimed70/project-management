package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.*;

public interface AuthService {
    LoginResponse login(LoginRequest request);
    UserResponseDto register(RegisterRequest request);
    LoginResponse refreshToken(RefreshTokenRequest request);
    UserResponseDto getCurrentUserDto();
}
