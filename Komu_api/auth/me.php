<?php
require_once "../config/cors.php";
require_once "../helpers/response.php";

session_start();

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Not authenticated", null, 401);
}

$user = $_SESSION["user"];

jsonResponse(true, "Authenticated user fetched", [

    "id" => $user["id"] ?? null,
    "first_name" => $user["first_name"] ?? null,
    "last_name"=> $user["last_name"] ?? null,
    "username" => $user["username"] ?? null,
    "email" => $user["email"] ?? null,
    "role" => $user["role"] ?? null,
    "official_role" => $user["official_role"] ?? null,
    "official_role_verified" => $user["official_role_verified"] ?? null,
    "barangay_id" => $user["barangay_id"] ?? null,
    'barangay_name' => $user["name"] ?? null,
    "municipality_id" => $user["municipality_id"] ?? null,
    "province_id" => $user["province_id"] ?? null
]);