
'use strict';

/* =========================================================
   SCHOOL OS 2.0 — APPLICATION CORE
   Fresh rebuild • Local storage • Responsive • Animated
   ========================================================= */

(() => {
  const STORAGE_KEY = 'schoolos_2_data_v2';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const DAYS = [
    'Понедельник',
    'Вторник',
    'Среда',
    'Четверг',
    'Пятница',
    'Суббота',
    'Воскресенье'
  ];

  const MONTHS = [
    'Январь', 'Февраль', 'Март', 'Апрель',
    'Май', 'Июнь', 'Июль', 'Август',
    'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  const DEFAULT_DATA = {
    profile: {
      name: '',
      className: '',
      academicYear: '2026–2027',
      profileType: 'general'
    },

    grades: [],
    homework: [],
    customSubjects: [],

    schedule: {
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
      7: []
    },

    scheduleExceptions: {},

    settings: {
      theme: 'dark',
      animations: true,
      quarter: 1
    }
  };

  let data = loadData();

  let currentPage = 'home';
  let selectedDate = dateKey(new Date());
  let calendarDate = new Date();
  let selectedCalendarDate = dateKey(new Date());
  let activeSubject = null;
  let homeworkFilter = 'active';

  /* =======================================================
     01. HELPERS
     ======================================================= */

  function uid() {
    return (
      Date.now().toString(36) +
      Math.random().toString(36).slice(2, 9)
    );
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);
  }

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function parseDate(value) {
    if (!value) return new Date();

    const parts = String(value).split('-').map(Number);

    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return new Date();
    }

    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatDate(value, options = {}) {
    const date = parseDate(value);

    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      ...options
    });
  }

  function getTodayDay() {
    const day = new Date().getDay();
    return day === 0 ? 7 : day;
  }

  function getQuarter(date = new Date()) {
    const month = date.getMonth();

    if (month >= 8 && month <= 10) return 1;
    if (month >= 11 || month <= 1) return 2;
    if (month >= 2 && month <= 3) return 3;

    return 4;
  }

  function average(values) {
    if (!values.length) return 0;

    return values.reduce((sum, value) => sum + value, 0) /
      values.length;
  }

  function formatAverage(value) {
    return value ? value.toFixed(2) : '—';
  }

  function getGradeValue(grade) {
    return Number(grade.value);
  }

  function toast(message, type = 'success') {
    let container = $('.toast-container');

    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const item = document.createElement('div');
    item.className = 'toast';
    item.textContent = message;

    if (type === 'error') {
      item.style.borderColor = 'var(--red)';
    }

    container.appendChild(item);

    setTimeout(() => {
      item.classList.add('removing');

      setTimeout(() => item.remove(), 300);
    }, 2800);
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      toast('Не удалось сохранить данные', 'error');
    }
  }

  function normalizeData(source) {
    const result = structuredClone(DEFAULT_DATA);

    if (!source || typeof source !== 'object') return result;

    result.profile = {
      ...result.profile,
      ...(source.profile || {})
    };

    result.grades = Array.isArray(source.grades)
      ? source.grades
      : [];

    result.homework = Array.isArray(source.homework)
      ? source.homework
      : [];

    result.customSubjects = Array.isArray(source.customSubjects)
      ? source.customSubjects
      : [];

    result.schedule = {
      ...result.schedule,
      ...(source.schedule || {})
    };

    result.scheduleExceptions = {
      ...(source.scheduleExceptions || {})
    };

    result.settings = {
      ...result.settings,
      ...(source.settings || {})
    };

    result.settings.theme =
      result.settings.theme === 'light' ? 'light' : 'dark';

    result.settings.animations =
      result.settings.animations !== false;

    for (let day = 1; day <= 7; day++) {
      if (!Array.isArray(result.schedule[day])) {
        result.schedule[day] = [];
      }
    }

    return result;
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) return normalizeData(DEFAULT_DATA);

      return normalizeData(JSON.parse(raw));
    } catch (error) {
      console.error('Ошибка загрузки:', error);
      return normalizeData(DEFAULT_DATA);
    }
  }

  function setText(selector, value) {
    const element = $(selector);
    if (element) element.textContent = value;
  }

  function setHTML(selector, value) {
    const element = $(selector);
    if (element) element.innerHTML = value;
  }

  function getFormValue(form, names, fallback = '') {
    for (const name of names) {
      const field = form.elements.namedItem(name);

      if (field && field.value !== undefined) {
        return field.value;
      }
    }

    return fallback;
  }

  /* =======================================================
     02. PROFILE AND REGISTRATION
     ======================================================= */

  function showRegistration() {
    const registration = $('#registration-screen');
    const app = $('#app');

    if (registration) registration.classList.remove('hidden');
    if (app) app.classList.add('hidden');
  }

  function showApplication() {
    const registration = $('#registration-screen');
    const app = $('#app');

    if (registration) registration.classList.add('hidden');
    if (app) app.classList.remove('hidden');

    const loader = $('#loader');

    if (loader) {
      setTimeout(() => loader.classList.add('hidden'), 350);
    }
  }

  function renderProfile() {
    const profile = data.profile;

    setText('#profile-name', profile.name || 'Ученик');
    setText('#profile-class', profile.className || 'Класс не указан');

    setText('#class-name', profile.className || '—');
    setText('#academic-year', profile.academicYear || '—');

    const nameFields = [
      '#profile-name-input',
      '#settings-name',
      '#edit-profile-name'
    ];

    nameFields.forEach(selector => {
      const field = $(selector);
      if (field) field.value = profile.name || '';
    });

    const classFields = [
      '#profile-class-input',
      '#settings-class',
      '#edit-profile-class'
    ];

    classFields.forEach(selector => {
      const field = $(selector);
      if (field) field.value = profile.className || '';
    });

    $$('.user-avatar, .topbar-avatar, .profile-avatar').forEach(el => {
      const initial = (profile.name || 'У').trim().charAt(0).toUpperCase();
      el.textContent = initial;
    });
  }

  function saveProfile(form) {
    const name = getFormValue(form, ['name', 'profileName', 'profile-name']).trim();
    const className = getFormValue(form, ['className', 'class', 'profileClass']).trim();
    const academicYear = getFormValue(
      form,
      ['academicYear', 'academic-year'],
      data.profile.academicYear
    );

    if (!name) {
      toast('Укажи имя', 'error');
      return;
    }

    data.profile.name = name;
    data.profile.className = className;
    data.profile.academicYear = academicYear;

    const profileType = getFormValue(form, ['profileType', 'profile-type']);

    if (profileType) data.profile.profileType = profileType;

    saveData();
    renderProfile();
    showApplication();
    toast('Профиль сохранён');
  }

  /* =======================================================
     03. SUBJECTS
     ======================================================= */

  function getAllSubjects() {
    const subjects = new Set(data.customSubjects);

    data.grades.forEach(item => {
      if (item.subject) subjects.add(item.subject);
    });

    data.homework.forEach(item => {
      if (item.subject) subjects.add(item.subject);
    });

    Object.values(data.schedule).forEach(lessons => {
      lessons.forEach(subject => {
        if (subject) subjects.add(subject);
      });
    });

    Object.values(data.scheduleExceptions).forEach(exception => {
      if (Array.isArray(exception)) {
        exception.forEach(subject => {
          if (subject) subjects.add(subject);
        });
      }
    });

    return [...subjects]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'ru'));
  }

  function ensureSubject(subject) {
    const name = String(subject || '').trim();

    if (!name) return false;

    const exists = getAllSubjects().some(
      item => item.toLowerCase() === name.toLowerCase()
    );

    if (!exists) {
      data.customSubjects.push(name);
      return true;
    }

    return false;
  }

  function fillSubjectSelect(select, selected = '') {
    if (!select) return;

    const subjects = getAllSubjects();
    const current = selected || select.value;

    select.innerHTML = `
      <option value="">Выбери предмет</option>
      ${subjects.map(subject => `
        <option value="${escapeHTML(subject)}">
          ${escapeHTML(subject)}
        </option>
      `).join('')}
    `;

    if (subjects.includes(current)) {
      select.value = current;
    }
  }

  function refreshSubjectSelectors() {
    $$(
      '#grade-subject, #homework-subject, #subject-filter, ' +
      '#grades-filter-subject, [data-subject-select]'
    ).forEach(select => {
      fillSubjectSelect(select);
    });
  }

  function renderSubjects() {
    const container =
      $('#grades-subject-list') ||
      $('#subjects-list') ||
      $('#subject-list');

    if (!container) return;

    const subjects = getAllSubjects();

    if (!subjects.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">✦</div>
          <h3>Пока нет предметов</h3>
          <p>Добавь первую оценку или создай предмет.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = subjects.map((subject, index) => {
      const grades = data.grades.filter(item => item.subject === subject);
      const values = grades.map(getGradeValue);
      const avg = average(values);

      return `
        <article class="subject-card"
          data-subject="${escapeHTML(subject)}"
          style="animation-delay:${Math.min(index * 45, 300)}ms">

          <h3>${escapeHTML(subject)}</h3>

          <div class="subject-average">
            ${values.length ? formatAverage(avg) : '—'}
          </div>

          <div class="subject-average-label">Средний балл</div>

          <div class="subject-card-footer">
            <span>${grades.length} оценок</span>
            <span>Подробнее →</span>
          </div>
        </article>
      `;
    }).join('');
  }

  /* =======================================================
     04. GRADES
     ======================================================= */

  function renderGrades() {
    refreshSubjectSelectors();

    const container =
      $('#grade-history') ||
      $('#grades-list') ||
      $('#grade-list');

    const subjectFilter =
      $('#grades-filter-subject')?.value ||
      $('#grade-filter-subject')?.value ||
      '';

    const grades = [...data.grades]
      .filter(item => !subjectFilter || item.subject === subjectFilter)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (container) {
      if (!grades.length) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">✦</div>
            <h3>Оценок пока нет</h3>
            <p>Добавь первую оценку, чтобы начать отслеживать успеваемость.</p>
          </div>
        `;
      } else {
        container.innerHTML = grades.map((grade, index) => `
          <div class="grade-row"
            data-grade-id="${escapeHTML(grade.id)}"
            style="animation-delay:${Math.min(index * 30, 250)}ms">

            <div class="grade-value grade-${Number(grade.value)}">
              ${escapeHTML(grade.value)}
            </div>

            <div class="grade-description">
              <strong>${escapeHTML(grade.subject)}</strong>
              <span>
                ${escapeHTML(grade.type || 'Обычная оценка')}
                ${grade.comment ? ' · ' + escapeHTML(grade.comment) : ''}
              </span>
            </div>

            <span class="grade-date">${formatDate(grade.date)}</span>

            <button class="icon-button"
              data-action="edit-grade"
              data-id="${escapeHTML(grade.id)}"
              aria-label="Редактировать">✎</button>

            <button class="icon-button"
              data-action="delete-grade"
              data-id="${escapeHTML(grade.id)}"
              aria-label="Удалить">×</button>
          </div>
        `).join('');
      }
    }

    renderGradeOverview();
    renderSubjects();
    renderStatistics();
  }

  function renderGradeOverview() {
    const values = data.grades.map(getGradeValue);
    const avg = average(values);

    setText('#grades-average', formatAverage(avg));
    setText('#grades-count', String(values.length));
    setText('#total-grades', String(values.length));

    const best = values.length ? Math.max(...values) : '—';
    setText('#best-grade', String(best));
  }

  function openGradeModal(grade = null) {
    const modal = $('#grade-modal');
    const form = $('#grade-form');

    if (!modal || !form) {
      toast('Форма оценки не найдена', 'error');
      return;
    }

    form.reset();

    fillSubjectSelect($('#grade-subject'), grade?.subject || activeSubject || '');

    const idField = form.elements.namedItem('id');
    if (idField) idField.value = grade?.id || '';

    const subject = $('#grade-subject');
    const value = $('#grade-value');
    const date = $('#grade-date');
    const type = $('#grade-type');
    const comment = $('#grade-comment');

    if (subject) subject.value = grade?.subject || activeSubject || '';
    if (value) value.value = grade?.value || '5';
    if (date) date.value = grade?.date || dateKey(new Date());
    if (type) type.value = grade?.type || 'Обычная оценка';
    if (comment) comment.value = grade?.comment || '';

    setText('#grade-modal-title', grade ? 'Изменить оценку' : 'Новая оценка');

    openModal(modal);
  }

  function saveGrade(form) {
    const id = getFormValue(form, ['id']);
    const subject = getFormValue(form, ['subject', 'grade-subject']).trim();
    const value = Number(getFormValue(form, ['value', 'grade-value']));
    const date = getFormValue(form, ['date', 'grade-date']);
    const type = getFormValue(form, ['type', 'grade-type'], 'Обычная оценка');
    const comment = getFormValue(form, ['comment', 'grade-comment']).trim();

    if (!subject) {
      toast('Выбери предмет', 'error');
      return;
    }

    if (![2, 3, 4, 5].includes(value)) {
      toast('Оценка должна быть от 2 до 5', 'error');
      return;
    }

    if (!date) {
      toast('Укажи дату', 'error');
      return;
    }

    ensureSubject(subject);

    const grade = {
      id: id || uid(),
      subject,
      value,
      date,
      type,
      comment
    };

    const index = data.grades.findIndex(item => item.id === grade.id);

    if (index >= 0) {
      data.grades[index] = grade;
    } else {
      data.grades.push(grade);
    }

    saveData();
    closeModal();
    renderAll();

    toast(index >= 0 ? 'Оценка обновлена' : 'Оценка добавлена');
  }

  function deleteGrade(id) {
    if (!confirm('Удалить эту оценку?')) return;

    data.grades = data.grades.filter(item => item.id !== id);

    saveData();
    renderAll();
    toast('Оценка удалена');
  }

  function addCustomSubject() {
    const input = $('#new-subject-name');
    if (!input) return;

    const name = input.value.trim();

    if (!name) {
      toast('Введи название предмета', 'error');
      return;
    }

    if (getAllSubjects().some(
      subject => subject.toLowerCase() === name.toLowerCase()
    )) {
      toast('Такой предмет уже существует', 'error');
      return;
    }

    data.customSubjects.push(name);

    saveData();
    refreshSubjectSelectors();

    const select = $('#grade-subject');
    if (select) select.value = name;

    input.value = '';

    renderSubjects();
    toast('Предмет добавлен');
  }

  /* =======================================================
     05. SUBJECT DETAIL
     ======================================================= */

  function openSubject(subject) {
    activeSubject = subject;

    const section = $('#subject-section');

    if (section) {
      const title = $('#subject-title');
      if (title) title.textContent = subject;
    }

    const grades = data.grades.filter(item => item.subject === subject);
    const values = grades.map(getGradeValue);

    setText('#subject-average', formatAverage(average(values)));
    setText('#subject-grade-count', String(grades.length));

    const gradeContainer = $('#subject-grade-list');

    if (gradeContainer) {
      gradeContainer.innerHTML = grades.length
        ? [...grades]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map(grade => `
            <div class="grade-row">
              <div class="grade-value grade-${grade.value}">
                ${grade.value}
              </div>
              <div class="grade-description">
                <strong>${escapeHTML(grade.type || 'Оценка')}</strong>
                <span>${formatDate(grade.date)}</span>
              </div>
            </div>
          `).join('')
        : '<p>Оценок пока нет.</p>';
    }

    const homeworkContainer = $('#subject-homework-list');

    if (homeworkContainer) {
      const tasks = data.homework.filter(item => item.subject === subject);

      homeworkContainer.innerHTML = tasks.length
        ? tasks.map(renderHomeworkCard).join('')
        : '<p>Домашних заданий пока нет.</p>';
    }

    navigate('subject');
  }

  /* =======================================================
     06. HOMEWORK
     ======================================================= */

  function renderHomeworkCard(item) {
    return `
      <article class="homework-card ${item.completed ? 'completed' : ''}"
        data-homework-id="${escapeHTML(item.id)}">

        <button class="homework-check"
          data-action="toggle-homework"
          data-id="${escapeHTML(item.id)}"
          aria-label="Отметить выполнение">
          ${item.completed ? '✓' : ''}
        </button>

        <div class="homework-card-info">
          <strong>${escapeHTML(item.title)}</strong>
          <span>
            ${escapeHTML(item.subject)}
            ${item.description ? ' · ' + escapeHTML(item.description) : ''}
          </span>
        </div>

        <span class="homework-due">
          ${item.dueDate ? formatDate(item.dueDate) : 'Без срока'}
        </span>

        <button class="icon-button"
          data-action="edit-homework"
          data-id="${escapeHTML(item.id)}">✎</button>

        <button class="icon-button"
          data-action="delete-homework"
          data-id="${escapeHTML(item.id)}">×</button>
      </article>
    `;
  }

  function renderHomework() {
    refreshSubjectSelectors();

    const active = data.homework.filter(item => !item.completed);
    const completed = data.homework.filter(item => item.completed);

    setText('#homework-active-count', String(active.length));
    setText('#homework-completed-count', String(completed.length));
    setText('#homework-total-count', String(data.homework.length));

    let items = [...data.homework];

    if (homeworkFilter === 'active') {
      items = items.filter(item => !item.completed);
    } else if (homeworkFilter === 'completed') {
      items = items.filter(item => item.completed);
    }

    items.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

    const container =
      $('#homework-list') ||
      $('#homework-items') ||
      $('#active-homework-list');

    if (container) {
      container.innerHTML = items.length
        ? items.map(renderHomeworkCard).join('')
        : `
          <div class="empty-state">
            <div class="empty-icon">✦</div>
            <h3>Заданий нет</h3>
            <p>Здесь появятся твои домашние задания.</p>
          </div>
        `;
    }

    const completedContainer = $('#completed-homework-list');

    if (completedContainer) {
      completedContainer.innerHTML = completed.length
        ? completed.map(renderHomeworkCard).join('')
        : '<p>Выполненных заданий пока нет.</p>';
    }
  }

  function openHomeworkModal(item = null) {
    const modal = $('#homework-modal');
    const form = $('#homework-form');

    if (!modal || !form) {
      toast('Форма задания не найдена', 'error');
      return;
    }

    form.reset();

    fillSubjectSelect(
      $('#homework-subject'),
      item?.subject || activeSubject || ''
    );

    const id = form.elements.namedItem('id');
    if (id) id.value = item?.id || '';

    const title = $('#homework-title');
    const subject = $('#homework-subject');
    const dueDate = $('#homework-date');
    const description = $('#homework-description');

    if (title) title.value = item?.title || '';
    if (subject) subject.value = item?.subject || activeSubject || '';
    if (dueDate) dueDate.value = item?.dueDate || '';
    if (description) description.value = item?.description || '';

    setText(
      '#homework-modal-title',
      item ? 'Изменить задание' : 'Новое задание'
    );

    openModal(modal);
  }

  function saveHomework(form) {
    const id = getFormValue(form, ['id']);
    const title = getFormValue(form, ['title', 'homework-title']).trim();
    const subject = getFormValue(form, ['subject', 'homework-subject']).trim();
    const dueDate = getFormValue(form, ['dueDate', 'date', 'homework-date']);
    const description = getFormValue(
      form,
      ['description', 'homework-description']
    ).trim();

    if (!title || !subject) {
      toast('Заполни название и предмет', 'error');
      return;
    }

    ensureSubject(subject);

    const item = {
      id: id || uid(),
      title,
      subject,
      dueDate,
      description,
      completed: false
    };

    const index = data.homework.findIndex(task => task.id === item.id);

    if (index >= 0) {
      item.completed = data.homework[index].completed;
      data.homework[index] = item;
    } else {
      data.homework.push(item);
    }

    saveData();
    closeModal();
    renderAll();

    toast(index >= 0 ? 'Задание обновлено' : 'Задание добавлено');
  }

  function toggleHomework(id) {
    const item = data.homework.find(task => task.id === id);
    if (!item) return;

    item.completed = !item.completed;

    saveData();
    renderHomework();
    renderHome();

    toast(item.completed ? 'Задание выполнено' : 'Задание возвращено');
  }

  function deleteHomework(id) {
    if (!confirm('Удалить задание?')) return;

    data.homework = data.homework.filter(item => item.id !== id);

    saveData();
    renderAll();
    toast('Задание удалено');
  }

  /* =======================================================
     07. SCHEDULE
     ======================================================= */

  function getScheduleForDate(date) {
    const key = dateKey(date);

    if (Array.isArray(data.scheduleExceptions[key])) {
      return data.scheduleExceptions[key];
    }

    const day = date.getDay() === 0 ? 7 : date.getDay();

    return data.schedule[day] || [];
  }

  function renderSchedule() {
    const date = parseDate(selectedDate);
    const lessons = getScheduleForDate(date);

    const container =
      $('#lesson-list') ||
      $('#lessons-list');

    const dateLabel = $('#schedule-date');

    if (dateLabel) {
      dateLabel.textContent = date.toLocaleDateString('ru-RU', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      });
    }

    if (!container) return;

    if (!lessons.length) {
      container.innerHTML = `
        <div class="schedule-empty">
          <div class="empty-icon">✦</div>
          <h3>На этот день уроков нет</h3>
          <p>Можешь добавить занятия через редактор расписания.</p>
          <button class="secondary-button"
            data-action="open-schedule-editor">
            Настроить расписание
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = lessons.map((lesson, index) => `
      <article class="lesson-card"
        style="animation-delay:${Math.min(index * 55, 350)}ms">

        <div class="lesson-number">${index + 1}</div>

        <div class="lesson-info">
          <strong>${escapeHTML(lesson)}</strong>
          <span>Урок ${index + 1}</span>
        </div>

        <span class="lesson-time">${index + 1} / ${lessons.length}</span>
      </article>
    `).join('');

    setText('#lesson-count', `${lessons.length} уроков`);
  }

  function renderWeekStrip() {
    const container = $('#week-strip');
    if (!container) return;

    const today = new Date();
    const monday = new Date(today);

    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

    const days = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);

      const key = dateKey(date);

      days.push(`
        <button class="day-tab ${selectedDate === key ? 'active' : ''}"
          data-date="${key}">

          <span>${['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'][i]}</span>
          <strong>${date.getDate()}</strong>
        </button>
      `);
    }

    container.innerHTML = days.join('');
  }

  function openScheduleEditor() {
    const modal = $('#schedule-modal') || $('#general-modal');
    const container = $('#schedule-settings-content');

    if (!modal || !container) {
      toast('Редактор расписания не найден', 'error');
      return;
    }

    const day = parseDate(selectedDate).getDay() || 7;
    const lessons = getScheduleForDate(parseDate(selectedDate));

    container.innerHTML = `
      <div class="form-field">
        <span>День недели</span>
        <select id="schedule-editor-day">
          ${DAYS.map((name, index) => `
            <option value="${index + 1}" ${day === index + 1 ? 'selected' : ''}>
              ${name}
            </option>
          `).join('')}
        </select>
      </div>

      <div id="schedule-editor-list">
        ${lessons.map((lesson, index) => scheduleEditorRow(lesson, index)).join('')}
      </div>

      <button class="secondary-button full-width"
        data-action="add-schedule-lesson">
        + Добавить урок
      </button>

      <div class="modal-actions">
        <button class="secondary-button" data-action="close-modal">
          Отмена
        </button>
        <button class="primary-button" data-action="save-schedule">
          Сохранить расписание
        </button>
      </div>
    `;

    openModal(modal);
  }

  function scheduleEditorRow(value = '', index = 0) {
    return `
      <div class="schedule-editor-row">
        <div class="lesson-number">${index + 1}</div>
        <input type="text"
          class="schedule-lesson-input"
          placeholder="Название предмета"
          value="${escapeHTML(value)}">
        <button type="button" data-action="remove-schedule-lesson">×</button>
      </div>
    `;
  }

  function addScheduleLesson() {
    const container = $('#schedule-editor-list');
    if (!container) return;

    const index = $$('.schedule-editor-row', container).length;

    container.insertAdjacentHTML(
      'beforeend',
      scheduleEditorRow('', index)
    );

    $('.schedule-lesson-input:last-child', container)?.focus();
  }

  function saveSchedule() {
    const day = Number($('#schedule-editor-day')?.value);
    const lessons = $$('.schedule-lesson-input')
      .map(input => input.value.trim())
      .filter(Boolean);

    if (!day || day < 1 || day > 7) return;

    data.schedule[day] = lessons;

    saveData();
    closeModal();

    renderSchedule();
    renderWeekStrip();
    renderSubjects();

    toast('Расписание сохранено');
  }

  /* =======================================================
     08. CALENDAR
     ======================================================= */

  function renderCalendar() {
    const container = $('#calendar-days');
    if (!container) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    setText('#calendar-month', `${MONTHS[month]} ${year}`);

    const firstDay = new Date(year, month, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = '';

    for (let i = 0; i < offset; i++) {
      html += '<div class="calendar-day empty"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const key = dateKey(date);

      const isToday = key === dateKey(new Date());
      const isSelected = key === selectedCalendarDate;

      const hasHomework = data.homework.some(
        item => item.dueDate === key && !item.completed
      );

      html += `
        <button class="calendar-day
          ${isToday ? 'today' : ''}
          ${isSelected ? 'selected' : ''}
          ${hasHomework ? 'has-event' : ''}"
          data-calendar-date="${key}">
          ${day}
        </button>
      `;
    }

    container.innerHTML = html;

    renderCalendarEvents();
  }

  function renderCalendarEvents() {
    const container = $('#calendar-events');
    if (!container) return;

    const tasks = data.homework.filter(
      item => item.dueDate === selectedCalendarDate
    );

    container.innerHTML = `
      <div class="panel-heading">
        <div>
          <h2>${formatDate(selectedCalendarDate)}</h2>
          <p>События и задания</p>
        </div>
      </div>

      ${tasks.length
        ? tasks.map(renderHomeworkCard).join('')
        : '<p>На эту дату событий нет.</p>'
      }
    `;
  }

  /* =======================================================
     09. STATISTICS
     ======================================================= */

  function getQuarterGrades() {
    const quarter = Number(data.settings.quarter || getQuarter());

    return data.grades.filter(item => {
      const month = parseDate(item.date).getMonth();

      const gradeQuarter =
        month >= 8 && month <= 10 ? 1 :
        month >= 11 || month <= 1 ? 2 :
        month >= 2 && month <= 3 ? 3 : 4;

      return gradeQuarter === quarter;
    });
  }

  function renderStatistics() {
    const grades = getQuarterGrades();
    const values = grades.map(getGradeValue);
    const avg = average(values);

    setText('#statistics-average', formatAverage(avg));
    setText('#statistics-count', String(grades.length));
    setText('#statistics-best', String(values.length ? Math.max(...values) : '—'));
    setText('#statistics-worst', String(values.length ? Math.min(...values) : '—'));

    const grouped = {};

    grades.forEach(grade => {
      if (!grouped[grade.subject]) grouped[grade.subject] = [];
      grouped[grade.subject].push(getGradeValue(grade));
    });

    const subjectStats = Object.entries(grouped)
      .map(([subject, numbers]) => ({
        subject,
        average: average(numbers),
        count: numbers.length
      }))
      .sort((a, b) => b.average - a.average);

    const container =
      $('#statistics-subjects') ||
      $('#subject-statistics');

    if (container) {
      container.innerHTML = subjectStats.length
        ? subjectStats.map(item => `
          <div class="subject-stat-row">
            <strong>${escapeHTML(item.subject)}</strong>
            <span>${formatAverage(item.average)}</span>
            <div class="progress-track">
              <div class="progress-fill"
                style="width:${Math.max(0, Math.min(100, item.average / 5 * 100))}%">
              </div>
            </div>
          </div>
        `).join('')
        : '<p>Пока недостаточно оценок для статистики.</p>';
    }

    renderRecommendations(subjectStats);
    drawPerformanceChart(grades);
  }

  function renderRecommendations(subjectStats) {
    const container =
      $('#recommendation-list') ||
      $('#recommendations-list');

    if (!container) return;

    if (!subjectStats.length) {
      container.innerHTML = `
        <div class="recommendation-card">
          <strong>Начни с первой оценки</strong>
          <p>Когда появятся оценки, здесь будут рекомендации по успеваемости.</p>
        </div>
      `;
      return;
    }

    const best = subjectStats[0];
    const worst = subjectStats[subjectStats.length - 1];

    const recommendations = [];

    if (best.average >= 4.5) {
      recommendations.push({
        title: `Сильная сторона — ${best.subject}`,
        text: `Средний балл ${formatAverage(best.average)}. Продолжай поддерживать результат.`
      });
    }

    if (worst.average < 4) {
      recommendations.push({
        title: `Обрати внимание на ${worst.subject}`,
        text: `Средний балл ${formatAverage(worst.average)}. Попробуй уделить предмету немного больше времени.`
      });
    }

    if (!recommendations.length) {
      recommendations.push({
        title: 'Хорошая динамика',
        text: 'Продолжай регулярно выполнять задания и следить за результатами.'
      });
    }

    container.innerHTML = recommendations.map(item => `
      <div class="recommendation-card">
        <strong>${escapeHTML(item.title)}</strong>
        <p>${escapeHTML(item.text)}</p>
      </div>
    `).join('');
  }

  function drawPerformanceChart(grades) {
    const canvas =
      $('#performance-chart') ||
      $('#grades-chart');

    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(rect.width, 300);
    const height = Math.max(rect.height, 200);
    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(document.documentElement);
    const muted = styles.getPropertyValue('--muted').trim() || '#888';
    const border = styles.getPropertyValue('--border').trim() || '#333';
    const accent = styles.getPropertyValue('--accent').trim() || '#a78bfa';

    const padding = { top: 15, right: 14, bottom: 28, left: 27 };

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let value = 2; value <= 5; value++) {
      const y = padding.top + chartHeight -
        ((value - 2) / 3) * chartHeight;

      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      ctx.fillStyle = muted;
      ctx.fillText(String(value), padding.left - 9, y);
    }

    const sorted = [...grades]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-12);

    if (!sorted.length) {
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.fillText('Добавь оценки для построения графика', width / 2, height / 2);
      return;
    }

    const points = sorted.map((grade, index) => {
      const x = sorted.length === 1
        ? padding.left + chartWidth / 2
        : padding.left + (index / (sorted.length - 1)) * chartWidth;

      const y = padding.top + chartHeight -
        ((getGradeValue(grade) - 2) / 3) * chartHeight;

      return { x, y, grade };
    });

    const gradient = ctx.createLinearGradient(0, padding.top, 0, height);

    gradient.addColorStop(0, 'rgba(167,139,250,.23)');
    gradient.addColorStop(1, 'rgba(167,139,250,0)');

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    points.forEach(point => ctx.lineTo(point.x, point.y));

    ctx.lineTo(points[points.length - 1].x, padding.top + chartHeight);
    ctx.lineTo(points[0].x, padding.top + chartHeight);
    ctx.closePath();

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();

    points.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    points.forEach(point => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = muted;

    points.forEach((point, index) => {
      if (index % Math.ceil(points.length / 5) === 0 ||
          index === points.length - 1) {
        const date = parseDate(point.grade.date);

        ctx.fillText(
          `${date.getDate()}.${date.getMonth() + 1}`,
          point.x,
          height - 18
        );
      }
    });
  }

  /* =======================================================
     10. HOME
     ======================================================= */

  function renderHome() {
    renderWeekStrip();
    renderSchedule();

    const today = dateKey(new Date());
    const tasks = data.homework.filter(
      item => item.dueDate === today && !item.completed
    );

    const container = $('#homework-today');

    if (container) {
      container.innerHTML = tasks.length
        ? tasks.map(renderHomeworkCard).join('')
        : '<p>На сегодня нет незавершённых заданий.</p>';
    }

    setText('#home-greeting', data.profile.name
      ? `Привет, ${data.profile.name}!`
      : 'Добро пожаловать!'
    );

    setText('#home-date', formatDate(today, {
      weekday: 'long',
      year: 'numeric'
    }));
  }

  /* =======================================================
     11. NAVIGATION
     ======================================================= */

  function navigate(page) {
    const target = $(`#${page}-section`);

    if (!target) {
      console.warn('Страница не найдена:', page);
      return;
    }

    currentPage = page;

    $$('.page, .app-section').forEach(section => {
      section.classList.remove('active');
    });

    target.classList.add('active');

    $$('[data-page]').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.page === page
      );
    });

    const labels = {
      home: 'Главная',
      grades: 'Оценки',
      statistics: 'Статистика',
      subject: 'Предмет',
      homework: 'Домашние задания',
      calendar: 'Календарь',
      schedule: 'Расписание',
      'schedule-settings': 'Расписание',
      profile: 'Профиль',
      settings: 'Настройки',
      backup: 'Резервная копия',
      about: 'О приложении'
    };

    setText('#current-page-title', labels[page] || 'School OS');

    closeDrawer();

    if (page === 'home') renderHome();
    if (page === 'grades') renderGrades();
    if (page === 'statistics') renderStatistics();
    if (page === 'subject') {
      if (activeSubject) openSubject(activeSubject);
    }
    if (page === 'homework') renderHomework();
    if (page === 'calendar') renderCalendar();
    if (page === 'schedule-settings') renderScheduleSettings();
    if (page === 'profile') renderProfile();
    if (page === 'settings') renderSettings();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDrawer() {
    $('#sidebar')?.classList.add('open');
    $('#drawer-overlay')?.classList.add('active');
  }

  function closeDrawer() {
    $('#sidebar')?.classList.remove('open');
    $('#drawer-overlay')?.classList.remove('active');
  }

  /* =======================================================
     12. SCHEDULE SETTINGS PAGE
     ======================================================= */

  function renderScheduleSettings() {
    const container = $('#schedule-settings-content');
    if (!container) return;

    container.innerHTML = DAYS.map((day, index) => {
      const lessons = data.schedule[index + 1] || [];

      return `
        <div class="content-panel" style="margin-bottom:14px">
          <div class="panel-heading">
            <h2>${day}</h2>
            <span>${lessons.length} уроков</span>
          </div>

          ${lessons.length
            ? lessons.map((lesson, lessonIndex) => `
              <div class="grade-row">
                <div class="lesson-number">${lessonIndex + 1}</div>
                <div class="grade-description">
                  <strong>${escapeHTML(lesson)}</strong>
                </div>
              </div>
            `).join('')
            : '<p>Занятий нет</p>'
          }

          <button class="secondary-button small"
            data-action="edit-schedule-day"
            data-day="${index + 1}">
            Изменить
          </button>
        </div>
      `;
    }).join('');
  }

  function editScheduleDay(day) {
    selectedDate = dateKey(new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate() + (day - getTodayDay())
    ));

    openScheduleEditor();

    const selector = $('#schedule-editor-day');
    if (selector) selector.value = String(day);

    const container = $('#schedule-editor-list');

    if (container) {
      container.innerHTML = (data.schedule[day] || [])
        .map((lesson, index) => scheduleEditorRow(lesson, index))
        .join('');
    }
  }

  /* =======================================================
     13. SETTINGS
     ======================================================= */

  function applyTheme() {
    document.documentElement.setAttribute(
      'data-theme',
      data.settings.theme || 'dark'
    );
  }

  function applyAnimationSettings() {
    document.documentElement.classList.toggle(
      'reduce-animations',
      data.settings.animations === false
    );
  }

  function renderSettings() {
    const theme = $('#settings-theme');
    const animations = $('#settings-animations');

    if (theme) theme.value = data.settings.theme;
    if (animations) animations.checked = data.settings.animations;

    applyTheme();
    applyAnimationSettings();
  }

  function updateTheme(value) {
    data.settings.theme = value === 'light' ? 'light' : 'dark';

    applyTheme();
    saveData();

    toast(data.settings.theme === 'light'
      ? 'Светлая тема включена'
      : 'Тёмная тема включена'
    );
  }

  function updateAnimations(enabled) {
    data.settings.animations = Boolean(enabled);

    applyAnimationSettings();
    saveData();

    toast(enabled ? 'Анимации включены' : 'Анимации отключены');
  }

  /* =======================================================
     14. MODALS
     ======================================================= */

  function openModal(modal) {
    if (!modal) return;

    modal.classList.add('active');

    const backdrop = $('#modal-backdrop');
    if (backdrop) backdrop.classList.add('active');

    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    $$('.modal').forEach(modal => modal.classList.remove('active'));

    $('#modal-backdrop')?.classList.remove('active');

    document.body.style.overflow = '';
  }

  /* =======================================================
     15. BACKUP
     ======================================================= */

  function exportBackup() {
    const backup = {
      application: 'School OS',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      data
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `school-os-backup-${dateKey(new Date())}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    toast('Резервная копия создана');
  }

  function importBackup(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const imported = parsed.data || parsed;

        if (!imported || typeof imported !== 'object') {
          throw new Error('Некорректный файл');
        }

        if (!confirm('Импортировать данные? Текущие данные будут заменены.')) {
          return;
        }

        data = normalizeData(imported);

        saveData();
        renderAll();

        toast('Данные успешно импортированы');
      } catch (error) {
        console.error(error);
        toast('Не удалось прочитать резервную копию', 'error');
      }
    };

    reader.readAsText(file);
  }

  function clearAllData() {
    if (!confirm('Удалить все данные приложения? Это действие нельзя отменить.')) {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);

    data = normalizeData(DEFAULT_DATA);

    saveData();
    renderAll();

    toast('Данные очищены');
  }

  /* =======================================================
     16. RENDER ALL
     ======================================================= */

  function renderAll() {
    applyTheme();
    applyAnimationSettings();

    renderProfile();
    renderHome();
    renderGrades();
    renderHomework();
    renderCalendar();
    renderStatistics();
    renderSubjects();
    renderSettings();
    renderScheduleSettings();
    refreshSubjectSelectors();
  }

  /* =======================================================
     17. EVENT HANDLERS
     ======================================================= */

  function bindEvents() {
    document.addEventListener('click', event => {
      const pageButton = event.target.closest('[data-page]');

      if (pageButton) {
        navigate(pageButton.dataset.page);
        return;
      }

      const dateButton = event.target.closest('[data-date]');

      if (dateButton) {
        selectedDate = dateButton.dataset.date;
        renderWeekStrip();
        renderSchedule();
        return;
      }

      const calendarButton = event.target.closest('[data-calendar-date]');

      if (calendarButton) {
        selectedCalendarDate = calendarButton.dataset.calendarDate;
        renderCalendar();
        return;
      }

      const subjectCard = event.target.closest('.subject-card');

      if (subjectCard) {
        openSubject(subjectCard.dataset.subject);
        return;
      }

      const actionButton = event.target.closest('[data-action]');

      if (!actionButton) return;

      const action = actionButton.dataset.action;
      const id = actionButton.dataset.id;

      switch (action) {
        case 'open-grade-modal':
        case 'add-grade':
          openGradeModal();
          break;

        case 'open-homework-modal':
        case 'add-homework':
          openHomeworkModal();
          break;

        case 'edit-grade': {
          const grade = data.grades.find(item => item.id === id);
          if (grade) openGradeModal(grade);
          break;
        }

        case 'delete-grade':
          deleteGrade(id);
          break;

        case 'edit-homework': {
          const item = data.homework.find(task => task.id === id);
          if (item) openHomeworkModal(item);
          break;
        }

        case 'delete-homework':
          deleteHomework(id);
          break;

        case 'toggle-homework':
          toggleHomework(id);
          break;

        case 'close-modal':
          closeModal();
          break;

        case 'open-schedule-editor':
          openScheduleEditor();
          break;

        case 'add-schedule-lesson':
          addScheduleLesson();
          break;

        case 'remove-schedule-lesson':
          actionButton.closest('.schedule-editor-row')?.remove();
          break;

        case 'save-schedule':
          saveSchedule();
          break;

        case 'edit-schedule-day':
          editScheduleDay(Number(actionButton.dataset.day));
          break;

        case 'open-drawer':
          openDrawer();
          break;

        case 'close-drawer':
          closeDrawer();
          break;

        case 'export-backup':
          exportBackup();
          break;

        case 'clear-data':
          clearAllData();
          break;

        case 'previous-month':
          calendarDate.setMonth(calendarDate.getMonth() - 1);
          renderCalendar();
          break;

        case 'next-month':
          calendarDate.setMonth(calendarDate.getMonth() + 1);
          renderCalendar();
          break;

        case 'add-custom-subject':
          addCustomSubject();
          break;

        case 'open-settings':
          navigate('settings');
          break;
      }
    });

    document.addEventListener('submit', event => {
      const form = event.target;

      if (!(form instanceof HTMLFormElement)) return;

      event.preventDefault();

      switch (form.id) {
        case 'registration-form':
          saveProfile(form);
          break;

        case 'grade-form':
          saveGrade(form);
          break;

        case 'homework-form':
          saveHomework(form);
          break;

        case 'profile-form':
          saveProfile(form);
          break;
      }
    });

    document.addEventListener('change', event => {
      const target = event.target;

      if (target.id === 'settings-theme') {
        updateTheme(target.value);
      }

      if (target.id === 'settings-animations') {
        updateAnimations(target.checked);
      }

      if (
        target.id === 'grades-filter-subject' ||
        target.id === 'grade-filter-subject'
      ) {
        renderGrades();
      }

      if (target.id === 'quarter-selector') {
        data.settings.quarter = Number(target.value);
        saveData();
        renderStatistics();
      }

      if (target.id === 'import-backup') {
        importBackup(target.files?.[0]);
        target.value = '';
      }
    });

    document.addEventListener('click', event => {
      if (
        event.target.id === 'modal-backdrop' ||
        event.target.classList.contains('modal-backdrop')
      ) {
        closeModal();
      }

      if (event.target.id === 'drawer-overlay') {
        closeDrawer();
      }
    });

    $('#add-subject-button')?.addEventListener('click', addCustomSubject);

    $('#new-subject-name')?.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        addCustomSubject();
      }
    });

    $('#backup-export-button')?.addEventListener('click', exportBackup);

    $('#clear-data-button')?.addEventListener('click', clearAllData);

    $('#menu-button')?.addEventListener('click', openDrawer);

    $('#drawer-close')?.addEventListener('click', closeDrawer);

    $('#grade-add-button')?.addEventListener('click', () => openGradeModal());

    $('#homework-add-button')?.addEventListener('click', () => openHomeworkModal());

    $$('.homework-filter, [data-homework-filter]').forEach(button => {
      button.addEventListener('click', () => {
        homeworkFilter =
          button.dataset.homeworkFilter ||
          button.dataset.filter ||
          'active';

        $$('.homework-filter, [data-homework-filter]').forEach(item => {
          item.classList.toggle('active', item === button);
        });

        renderHomework();
      });
    });

    $('#calendar-prev')?.addEventListener('click', () => {
      calendarDate.setMonth(calendarDate.getMonth() - 1);
      renderCalendar();
    });

    $('#calendar-next')?.addEventListener('click', () => {
      calendarDate.setMonth(calendarDate.getMonth() + 1);
      renderCalendar();
    });

    $('#date-selector')?.addEventListener('change', event => {
      if (!event.target.value) return;

      selectedDate = event.target.value;
      renderWeekStrip();
      renderSchedule();
    });

    window.addEventListener('resize', () => {
      if (currentPage === 'statistics') {
        renderStatistics();
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeModal();
        closeDrawer();
      }
    });
  }

  /* =======================================================
     18. INITIALIZATION
     ======================================================= */

  function init() {
    applyTheme();
    applyAnimationSettings();

    bindEvents();

    const registrationForm = $('#registration-form');

    if (!data.profile.name && registrationForm) {
      showRegistration();
    } else {
      showApplication();
    }

    renderAll();

    const dateSelector = $('#date-selector');

    if (dateSelector) {
      dateSelector.value = selectedDate;
    }

    const quarterSelector = $('#quarter-selector');

    if (quarterSelector) {
      quarterSelector.value = String(
        data.settings.quarter || getQuarter()
      );
    }

    console.log('School OS initialized successfully.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
/* Полностью отключаем стартовый экран */
#loader,
#initial-loader {
  display: none !important;
}
})();

