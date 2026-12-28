<?php

// Real credentials go in database.local.php, which Git ignores.
// Copy database.local.example.php to database.local.php and fill it in.
$localConfig = __DIR__ . "/database.local.php";
$config = is_file($localConfig) ? require $localConfig : [];

$host = $config["host"] ?? "localhost";
$port = $config["port"] ?? "5432";
$dbname = $config["dbname"] ?? "Komu";
$user = $config["user"] ?? "postgres";
$password = $config["password"] ?? "";

try {
    $pdo = new PDO(
        "pgsql:host=$host;port=$port;dbname=$dbname",
        $user,
        $password
    );

    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    error_log("Database connection failed: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed"
    ]);
    exit;
}
