package com.example.enterprisehub.service;

public interface EmailService {
    void sendRegistrationWelcomeEmail(String toEmail, String username);
    void sendTaskAssignmentEmail(String toEmail, String taskTitle, String projectName);
    void sendHtmlEmail(String to, String subject, String body);
}
