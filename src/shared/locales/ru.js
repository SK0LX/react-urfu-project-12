export default {
  "common": {
    "appName": "Hexlet Chat",
    "description": "Hexlet Chat — чат для общения с командой",
    "logout": "Выйти",
    "send": "Отправить",
    "cancel": "Отмена",
    "close": "Закрыть",
    "retry": "Повторить",
    "remove": "Удалить",
    "rename": "Переименовать"
  },
  "auth": {
    "username": "Имя пользователя",
    "nickname": "Ваш ник",
    "password": "Пароль",
    "confirmPassword": "Подтвердите пароль",
    "togglePasswordVisibility": "Переключить видимость ввода",
    "login": "Войти",
    "signup": "Регистрация",
    "register": "Зарегистрироваться",
    "backToLogin": "Уже есть аккаунт? Войти",
    "errors": {
      "invalidCredentials": "Неверные имя пользователя или пароль",
      "loginFailed": "Не удалось выполнить вход. Попробуйте ещё раз.",
      "usernameTaken": "Такой пользователь уже существует",
      "signupFailed": "Не удалось зарегистрироваться. Попробуйте ещё раз."
    }
  },
  "validation": {
    "required": "Обязательное поле",
    "nameLength": "От {{min}} до {{max}} символов",
    "passwordLength": "Не менее {{min}} символов",
    "passwordsMatch": "Пароли должны совпадать"
  },
  "chat": {
    "loadFailed": "Не удалось загрузить чат",
    "checkConnection": "Проверьте соединение и попробуйте ещё раз.",
    "loading": "Загружаем чат...",
    "disconnected": "Соединение с чатом потеряно. Восстанавливаем связь…",
    "refreshFailed": "Не удалось обновить чат. Показаны ранее загруженные сообщения."
  },
  "channels": {
    "title": "Каналы",
    "create": "Добавить канал",
    "rename": "Переименовать канал",
    "remove": "Удалить канал",
    "name": "Имя канала",
    "select": "Выберите канал",
    "empty": "Нет каналов",
    "displayName": "# {{name}}",
    "manage": "Управление каналом",
    "manageDescription": "Управление каналом {{name}}",
    "addButton": "+",
    "removeConfirmation": "Удалить канал «{{name}}» и все его сообщения?",
    "errors": {
      "exists": "Такой канал уже существует",
      "saveFailed": "Не удалось сохранить канал. Попробуйте ещё раз.",
      "removeFailed": "Не удалось удалить канал. Попробуйте ещё раз."
    }
  },
  "messages": {
    "title": "Сообщения",
    "empty": "Пока нет сообщений",
    "input": "Новое сообщение",
    "placeholder": "Введите сообщение...",
    "count_one": "{{count}} сообщение",
    "count_few": "{{count}} сообщения",
    "count_many": "{{count}} сообщений",
    "count_other": "{{count}} сообщения",
    "errors": {
      "required": "Введите сообщение",
      "sendFailed": "Не удалось подтвердить отправку. Текст сохранён — попробуйте ещё раз."
    }
  },
  "notifications": {
    "errorTitle": "Ошибка соединения",
    "close": "Закрыть уведомление",
    "connectionLost": "Ошибка соединения",
    "loadFailed": "Не удалось получить данные чата. Попробуйте загрузить их ещё раз.",
    "requestFailed": "Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.",
    "channelCreated": "Канал создан",
    "channelRenamed": "Канал переименован",
    "channelRemoved": "Канал удалён"
  },
  "notFound": {
    "code": "404",
    "title": "Страница не найдена",
    "description": "Проверьте адрес или вернитесь на главную страницу.",
    "home": "На главную"
  }
}
