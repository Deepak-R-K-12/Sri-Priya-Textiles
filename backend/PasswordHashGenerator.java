import java.io.Console;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordHashGenerator {
    public static void main(String[] args) {
        Console console = System.console();

        if (console == null) {
            System.out.println("Run this from a normal PowerShell terminal.");
            return;
        }

        char[] password = console.readPassword("Enter admin password: ");

        String hash = new BCryptPasswordEncoder().encode(
            new String(password)
        );

        System.out.println("Your BCrypt hash:");
        System.out.println(hash);
    }
}
