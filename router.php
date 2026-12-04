<?php
declare(strict_types=1);

$path = rawurldecode((string)(parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/'));
$page = basename($path);
$protectedPages = [
    'biblioteca.html', 'calculadoras.html', 'curso.html', 'dashboard.html',
    'diagnostico.html', 'educacao.html', 'metas.html', 'movimentacoes.html',
    'perfil.html', 'planejamento.html', 'praticar.html', 'relatorios.html',
    'reserva.html', 'simulador.html',
];

if (in_array($page, $protectedPages, true)) {
    $_GET['path'] = $page;
    require __DIR__ . '/api/page-router.php';
}

$documentRoot = realpath(__DIR__);
$requestedFile = $documentRoot === false
    ? false
    : realpath($documentRoot . DIRECTORY_SEPARATOR . ltrim(str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $path), DIRECTORY_SEPARATOR));
$rootPrefix = $documentRoot === false
    ? ''
    : rtrim($documentRoot, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
$isInsideDocumentRoot = $requestedFile !== false
    && ($requestedFile === $documentRoot
        || strncasecmp($requestedFile, $rootPrefix, strlen($rootPrefix)) === 0);

if (!$isInsideDocumentRoot) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Página não encontrada.');
}

return false;
