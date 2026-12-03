<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

try {
    api_method('POST');
    api_require_csrf();
    $input = api_input();
    if (($input['action'] ?? '') !== 'enter') {
        api_error('unknown_action', 'Ação de demonstração não reconhecida.', 400);
    }

    $pdo = api_db();
    $email = 'apresentacao@cashy.example';
    $name = 'Marina (conta de apresentação)';
    $pdo->beginTransaction();

    $findUser = $pdo->prepare('SELECT user_id, full_name FROM users WHERE email = ? FOR UPDATE');
    $findUser->execute([$email]);
    $user = $findUser->fetch();
    if ($user && (string)$user['full_name'] !== $name) {
        api_error('demo_account_conflict', 'O e-mail reservado para a demonstração já está em uso. Peça ao administrador para conferir a conta de apresentação.', 409);
    }

    if (!$user) {
        $randomPassword = bin2hex(random_bytes(32));
        $createUser = $pdo->prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)');
        $createUser->execute([$name, $email, password_hash($randomPassword, PASSWORD_DEFAULT)]);
        $userId = (int)$pdo->lastInsertId();
    } else {
        $userId = (int)$user['user_id'];
    }

    foreach ([
        'financial_transactions', 'financial_goals', 'course_progress',
        'education_checklists', 'education_activity', 'education_course_state', 'user_profiles',
    ] as $table) {
        $delete = $pdo->prepare('DELETE FROM ' . $table . ' WHERE user_id = ?');
        $delete->execute([$userId]);
    }

    $today = new DateTimeImmutable('today');
    $currentDate = $today->format('Y-m-d');
    $previousDate = $today->modify('first day of previous month')->modify('+10 days')->format('Y-m-d');
    $transactions = [
        ['Salário mensal', 'income', 'Renda', 5000, $previousDate],
        ['Trabalho freelancer', 'income', 'Renda extra', 200, $previousDate],
        ['Aluguel', 'expense', 'Moradia', 1800, $previousDate],
        ['Compras do mês', 'expense', 'Mercado', 780, $previousDate],
        ['Transporte', 'expense', 'Transporte', 350, $previousDate],
        ['Internet e telefone', 'expense', 'Contas', 220, $previousDate],
        ['Consulta e farmácia', 'expense', 'Saúde', 150, $previousDate],
        ['Refeições fora', 'expense', 'Alimentação', 340, $previousDate],
        ['Cinema e passeios', 'expense', 'Lazer', 280, $previousDate],
        ['Curso online', 'expense', 'Educação', 200, $previousDate],
        ['Salário mensal', 'income', 'Renda', 5000, $currentDate],
        ['Trabalho freelancer', 'income', 'Renda extra', 500, $currentDate],
        ['Aluguel', 'expense', 'Moradia', 1800, $currentDate],
        ['Compras do mês', 'expense', 'Mercado', 880, $currentDate],
        ['Transporte', 'expense', 'Transporte', 360, $currentDate],
        ['Internet e telefone', 'expense', 'Contas', 220, $currentDate],
        ['Consulta e farmácia', 'expense', 'Saúde', 120, $currentDate],
        ['Refeições fora', 'expense', 'Alimentação', 470, $currentDate],
        ['Cinema e passeios', 'expense', 'Lazer', 330, $currentDate],
        ['Curso online', 'expense', 'Educação', 240, $currentDate],
    ];
    $insertTransaction = $pdo->prepare(
        'INSERT INTO financial_transactions (user_id, description, entry_type, category, amount, entry_date)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    foreach ($transactions as [$description, $type, $category, $amount, $date]) {
        $insertTransaction->execute([$userId, $description, $type, $category, $amount, $date]);
    }

    $goalStatement = $pdo->prepare(
        'INSERT INTO financial_goals (user_id, name, saved_amount, target_amount, due_date) VALUES (?, ?, ?, ?, ?)'
    );
    $goalStatement->execute([$userId, 'Reserva de emergência', 1800, 6000, $today->modify('+6 months')->format('Y-m-d')]);
    $goalStatement->execute([$userId, 'Viagem de férias', 1100, 3500, $today->modify('+10 months')->format('Y-m-d')]);

    $profile = $pdo->prepare(
        'INSERT INTO user_profiles (user_id, avatar_key, avatar_color, notification_preferences) VALUES (?, ?, ?, ?)'
    );
    $profile->execute([$userId, 'sun', 'green', json_encode(['learning_reminder' => true], JSON_THROW_ON_ERROR)]);

    $pdo->prepare('INSERT INTO course_progress (user_id, course_id) VALUES (?, ?), (?, ?)')
        ->execute([$userId, 'primeiros-passos', $userId, 'orcamento-credito-dividas']);
    $pdo->prepare(
        'INSERT INTO education_course_state (user_id, course_id, last_topic_index, completed_topics, quiz_history) VALUES (?, ?, ?, ?, ?)'
    )->execute([$userId, 'consumo-objetivos', 2, '[0,1]', '[]']);

    $activity = $pdo->prepare(
        'INSERT INTO education_activity (user_id, course_id, event_type, topic_index, reward_key, points, details_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $studyEvents = [
        ['orcamento-credito-dividas', 'course_opened', -1, 'demo:orcamento:aberto', 0, ['demo' => true], $today->modify('-1 day')],
        ['orcamento-credito-dividas', 'topic_completed', 0, 'demo:orcamento:topico:0', 10, ['topic_index' => 0], $today->modify('-1 day')],
        ['orcamento-credito-dividas', 'topic_completed', 1, 'demo:orcamento:topico:1', 10, ['topic_index' => 1], $today],
        ['primeiros-passos', 'quiz_completed', -1, 'demo:primeiros-passos:quiz', 20, ['score' => 3, 'total' => 3], $today],
        ['primeiros-passos', 'course_completed', -1, 'demo:primeiros-passos:concluido', 30, ['demo' => true], $today],
    ];
    foreach ($studyEvents as [$courseId, $type, $topicIndex, $rewardKey, $points, $details, $createdAt]) {
        $activity->execute([
            $userId,
            $courseId,
            $type,
            $topicIndex,
            $rewardKey,
            $points,
            json_encode($details, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            $createdAt->format('Y-m-d H:i:s'),
        ]);
    }

    $pdo->commit();
    api_login_user($userId, $name, $email, false);
    $_SESSION['demo_account'] = true;
    api_json([
        'ok' => true,
        'demo_account' => true,
        'user' => ['id' => $userId, 'name' => $name, 'email' => $email],
        'csrf_token' => api_csrf_token(),
        'message' => 'Conta de apresentação preparada com dados fictícios.',
    ]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    api_db_failure($error);
}
