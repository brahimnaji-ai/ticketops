import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.springframework.security.crypto.bcrypt.BCrypt;

// Local tooling only. The password is supplied on stdin as UTF-8 Base64.
class BootstrapPasswordHash {
    public static void main(String[] args) throws Exception {
        var reader = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        var password = new String(Base64.getDecoder().decode(reader.readLine()), StandardCharsets.UTF_8);
        System.out.println(BCrypt.hashpw(password, BCrypt.gensalt(10)));
    }
}
