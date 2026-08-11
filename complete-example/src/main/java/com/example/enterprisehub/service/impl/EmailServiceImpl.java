package com.example.enterprisehub.service.impl;

import com.example.enterprisehub.service.EmailService;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:noreply@enterprisehub.com}")
    private String fromEmail;

    public EmailServiceImpl(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Override
    @Async
    public void sendRegistrationWelcomeEmail(String toEmail, String username) {
        String html = "<h1>Welcome to EnterpriseHub, " + username + "!</h1><p>Your enterprise account has been created successfully.</p>";
        sendHtmlEmail(toEmail, "Welcome to EnterpriseHub", html);
    }

    @Override
    @Async
    public void sendTaskAssignmentEmail(String toEmail, String taskTitle, String projectName) {
        String html = "<h2>Task Assignment Alert</h2><p>You have been assigned to task: <b>" + taskTitle + "</b> in project <i>" + projectName + "</i>.</p>";
        sendHtmlEmail(toEmail, "New Task Assigned: " + taskTitle, html);
    }

    @Override
    @Async
    public void sendHtmlEmail(String to, String subject, String body) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body, true);
            mailSender.send(message);
            System.out.println("[EmailService] Email sent to " + to + " (subject: " + subject + ")");
        } catch (Exception e) {
            // Silently handle SMTP connection errors in dev/testing mode
            System.err.println("[EmailService] Could not send email to " + to + " (MailHog/SMTP offline): " + e.getMessage());
        }
    }
}
