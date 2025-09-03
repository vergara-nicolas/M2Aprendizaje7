$(function () {
  const catalog = {
    forrest: {
      title: "Forrest Gump",
      price: 6500,
      schedules: ["12:00", "16:00", "20:00"],
      capacity: { "12:00": 30, "16:00": 25, "20:00": 20 }
    },
    reyleon: {
      title: "El Rey León",
      price: 7000,
      schedules: ["13:30", "17:30", "21:30"],
      capacity: { "13:30": 35, "17:30": 30, "21:30": 18 }
    },
    starwars: {
      title: "Star Wars: El despertar de la fuerza",
      price: 6000,
      schedules: ["11:00", "15:00", "19:00"],
      capacity: { "11:00": 40, "15:00": 28, "19:00": 22 }
    }
  };
    // Referencias a elementos
  const $reserveModal = new bootstrap.Modal(document.getElementById("reserveModal"));
  const $confirmModal = new bootstrap.Modal(document.getElementById("confirmModal"));
  const $pelicula = $("#peliculaSelect");
  const $horario = $("#horarioSelect");
  const $cantidad = $("#cantidadInput");
  const $dispTxt = $("#disponibilidadTxt");
  const $totalChip = $("#totalChip");

  // Simulación inputs de pago
  const $cardNumber = $("#cardNumber");
  const $cardName = $("#cardName");
  const $cardCVV = $("#cardCVV");

  let currentMovieKey = null;

  // --- Helpers ---
  function clp(n) {
    return n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
  }
  function calcTotal() {
    if (!currentMovieKey) return 0;
    const price = catalog[currentMovieKey].price;
    const qty = Number($cantidad.val() || 0);
    return price * qty;
  }
  function refreshTotal() { $totalChip.text(clp(calcTotal())); }

  function fillMovies(selectKey = null) {
    $pelicula.empty();
    Object.keys(catalog).forEach(k => {
      const m = catalog[k];
      const $opt = $("<option>").val(k).text(`${m.title} — ${clp(m.price)}`);
      $pelicula.append($opt);
    });
    if (selectKey && catalog[selectKey]) $pelicula.val(selectKey);
    currentMovieKey = $pelicula.val();
  }

  function fillSchedules() {
    $horario.empty();
    const m = catalog[currentMovieKey];
    m.schedules.forEach(t => $horario.append($("<option>").val(t).text(t)));
    updateAvailabilityText();
  }

  function updateAvailabilityText() {
    const m = catalog[currentMovieKey];
    const t = $horario.val();
    const left = m.capacity[t];
    $dispTxt.text(`Asientos disponibles: ${left}`);
    const maxQty = Math.min(10, left);
    $cantidad.attr("max", Math.max(1, maxQty));
    if (Number($cantidad.val() || 0) > maxQty) $cantidad.val(maxQty);
    refreshTotal();
  }

  // Formateo simple de tarjeta
  $cardNumber.on("input", function () {
    let v = $(this).val().replace(/\D/g, "").slice(0, 16);
    v = v.replace(/(\d{4})(?=\d)/g, "$1 ");
    $(this).val(v);
  });

  $(".reservar-btn").on("click", function () {
    const movieKey = $(this).data("movie");

    fillMovies(movieKey);
    fillSchedules();
    $cantidad.val(1);
    refreshTotal();

    // Limpiar validaciones de un intento anterior
    $("#reserveForm")[0].reset();
    $pelicula.val(movieKey);
    fillSchedules();
    $cantidad.val(1);
    refreshTotal();
    $("#reserveForm .is-invalid").removeClass("is-invalid");

    $reserveModal.show();
  });

  // Cuando cambia película u horario
  $pelicula.on("change", function () {
    currentMovieKey = $(this).val();
    fillSchedules();
    refreshTotal();
  });
  $horario.on("change", function () {
    updateAvailabilityText();
  });
  $cantidad.on("input", refreshTotal);

  $("#confirmBtn").on("click", function () {
    const form = $("#reserveForm")[0];
    let valid = true;

    if (!$pelicula.val()) { $pelicula.addClass("is-invalid"); valid = false; } else { $pelicula.removeClass("is-invalid"); }
    if (!$horario.val()) { $horario.addClass("is-invalid"); valid = false; } else { $horario.removeClass("is-invalid"); }

    const qty = Number($cantidad.val());
    if (!qty || qty < 1) { $cantidad.addClass("is-invalid"); valid = false; } else { $cantidad.removeClass("is-invalid"); }

    //
    const cleanCard = $cardNumber.val().replace(/\s/g, "");
    if (cleanCard.length < 13) { $cardNumber.addClass("is-invalid"); valid = false; } else { $cardNumber.removeClass("is-invalid"); }
    if (!$cardName.val().trim()) { $cardName.addClass("is-invalid"); valid = false; } else { $cardName.removeClass("is-invalid"); }
    if (!/^\d{3,4}$/.test($cardCVV.val())) { $cardCVV.addClass("is-invalid"); valid = false; } else { $cardCVV.removeClass("is-invalid"); }

    if (!valid) return;

    // Chequear disponibilidad
    const movie = catalog[currentMovieKey];
    const time = $horario.val();
    const left = movie.capacity[time];

    if (qty > left) {
      // feedback simple
      $dispTxt.text(`Asientos disponibles: ${left} (reduce la cantidad)`).addClass("text-danger");
      setTimeout(() => $dispTxt.removeClass("text-danger"), 1200);
      return;
    }

    // Descontar cupos y confirmar
    movie.capacity[time] -= qty;
    updateAvailabilityText();

    // Datos de confirmación
    const rid = "CF-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    $("#cId").text(rid);
    $("#cMovie").text(movie.title);
    $("#cTime").text(time);
    $("#cQty").text(qty);
    $("#cTotal").text(clp(qty * movie.price));

    $reserveModal.hide();
    $confirmModal.show();
  });

  // Poblar selects al cargar (por si abres sin pulsar ninguna tarjeta)
  fillMovies(Object.keys(catalog)[0]);
  fillSchedules();
  $cantidad.val(1);
  refreshTotal();
});
