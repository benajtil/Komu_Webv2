<?php

function getAdminScope(array $currentUser, string $tableAlias = "u"): array
{
    $role = $currentUser["role"] ?? null;

    if ($role === "super_admin") {
        return [
            "allowed" => true,
            "where_sql" => "",
            "params" => []
        ];
    }

    if ($role === "municipal_admin") {
        $municipalityId = (int)($currentUser["municipality_id"] ?? 0);

        if ($municipalityId <= 0) {
            return [
                "allowed" => false,
                "where_sql" => "",
                "params" => []
            ];
        }

        return [
            "allowed" => true,
            "where_sql" => "{$tableAlias}.municipality_id = :scope_municipality_id",
            "params" => [
                "scope_municipality_id" => $municipalityId
            ]
        ];
    }

    if ($role === "barangay_admin") {
        $barangayId = (int)($currentUser["barangay_id"] ?? 0);

        if ($barangayId <= 0) {
            return [
                "allowed" => false,
                "where_sql" => "",
                "params" => []
            ];
        }

        return [
            "allowed" => true,
            "where_sql" => "{$tableAlias}.barangay_id = :scope_barangay_id",
            "params" => [
                "scope_barangay_id" => $barangayId
            ]
        ];
    }

    return [
        "allowed" => false,
        "where_sql" => "",
        "params" => []
    ];
}