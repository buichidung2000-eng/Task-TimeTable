import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { STORAGE_KEYS, readStorage, writeStorage } from "../utils/dateUtils";

const getWeatherMeta = (code) => {
  if (code === 0) return { icon: "☀️", label: "Trời quang" };
  if (code === 1) return { icon: "🌤️", label: "Ít mây" };
  if (code === 2) return { icon: "⛅", label: "Mây rải rác" };
  if (code === 3) return { icon: "☁️", label: "Nhiều mây" };
  if (code <= 48) return { icon: "🌫️", label: "Sương mù" };
  if (code <= 57) return { icon: "🌦️", label: "Mưa phùn" };
  if (code <= 67) return { icon: "🌧️", label: "Có mưa" };
  if (code <= 77) return { icon: "❄️", label: "Có tuyết" };
  if (code <= 82) return { icon: "🌦️", label: "Mưa rào" };
  if (code <= 86) return { icon: "🌨️", label: "Mưa tuyết" };
  return { icon: "⛈️", label: "Dông bão" };
};

const formatTemp = (tempC, unit) =>
  unit === "F" ? `${Math.round((tempC * 9) / 5 + 32)}°F` : `${Math.round(tempC)}°C`;

const formatTempNum = (tempC, unit) =>
  unit === "F" ? `${Math.round((tempC * 9) / 5 + 32)}°` : `${Math.round(tempC)}°`;

const formatDayLabel = (dateStr, idx) => {
  if (idx === 0) return "Hôm nay";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  const names = ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
  return `${names[dateObj.getDay()]} (${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")})`;
};

const getSmartTip = (weather) => {
  if (!weather) return null;
  const { current, hourly, daily } = weather;
  const todayUv = daily[0]?.uvMax ?? 0;

  if (current.code >= 95) {
    return {
      icon: "⛈️",
      text: "Đang có dông bão — hạn chế di chuyển và đi sớm hơn nếu có tiết học.",
    };
  }
  const nextRainHour = hourly.slice(0, 6).find((h) => h.rainProb >= 50);
  if (nextRainHour) {
    return {
      icon: "☔",
      text: `Khả năng mưa ${nextRainHour.rainProb}% lúc ${nextRainHour.hourLabel} — nhớ mang áo mưa/dù khi đi học!`,
    };
  }
  if (current.tempC >= 34) {
    return { icon: "🥵", text: "Trời khá nóng — mang theo nước uống và đội nón khi ra ngoài." };
  }
  if (todayUv >= 8) {
    return { icon: "🧴", text: `Chỉ số UV cao (${Math.round(todayUv)}) — nên che chắn kỹ giữa trưa.` };
  }
  if (current.wind >= 30) {
    return { icon: "💨", text: "Gió khá mạnh — cẩn thận khi đi xe máy qua cầu hoặc đường thoáng." };
  }
  return { icon: "✨", text: "Thời tiết thuận lợi cho việc di chuyển và học tập hôm nay." };
};

export default function WeatherWidget() {
  const [city, setCity] = useState(() => readStorage(STORAGE_KEYS.weatherCity, "Ho Chi Minh"));
  const [unit, setUnit] = useState(() => readStorage(STORAGE_KEYS.weatherUnit, "C"));
  const [searchInput, setSearchInput] = useState(city);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("hourly");
  const widgetRef = useRef(null);
  const requestIdRef = useRef(0);
  const abortRef = useRef(null);

  // Start a new request: cancel the previous network call and hand back a fresh id + signal.
  const beginRequest = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    return { reqId: ++requestIdRef.current, signal: abortRef.current.signal };
  }, []);

  // Cancel any in-flight request when the widget unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  const loadForecastByCoords = useCallback(async (lat, lon, displayName, reqId, signal) => {
    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&hourly=temperature_2m,precipitation_probability,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max` +
      `&timezone=auto&forecast_days=7`;

    const res = await fetch(forecastUrl, { signal });
    if (!res.ok) throw new Error("Forecast API failed");
    const data = await res.json();

    // Ignore stale responses if the user triggered a newer search
    if (reqId !== requestIdRef.current) return;

    const currentHourPrefix = data.current.time.slice(0, 13);
    const startIdx = Math.max(
      0,
      data.hourly.time.findIndex((t) => t.slice(0, 13) === currentHourPrefix)
    );

    const hourlyList = data.hourly.time.slice(startIdx, startIdx + 12).map((t, idx) => ({
      time: t,
      hourLabel: idx === 0 ? "Bây giờ" : t.slice(11, 16),
      tempC: data.hourly.temperature_2m[startIdx + idx],
      rainProb: data.hourly.precipitation_probability?.[startIdx + idx] ?? 0,
      code: data.hourly.weather_code[startIdx + idx],
    }));

    const dailyList = data.daily.time.map((dateStr, idx) => ({
      dateStr,
      dayLabel: formatDayLabel(dateStr, idx),
      code: data.daily.weather_code[idx],
      minC: data.daily.temperature_2m_min[idx],
      maxC: data.daily.temperature_2m_max[idx],
      rainProb: data.daily.precipitation_probability_max?.[idx] ?? 0,
      uvMax: data.daily.uv_index_max?.[idx] ?? 0,
    }));

    const now = new Date();
    const updatedAt = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    setWeather({
      name: displayName,
      lat,
      lon,
      updatedAt,
      current: {
        tempC: data.current.temperature_2m,
        feelsLikeC: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        wind: Math.round(data.current.wind_speed_10m),
        code: data.current.weather_code,
        rainNow: hourlyList[0]?.rainProb ?? 0,
      },
      hourly: hourlyList,
      daily: dailyList,
    });
  }, []);

  const fetchWeatherByCity = useCallback(
    async (targetCity) => {
      const cleaned = targetCity.trim();
      if (!cleaned) return;
      const { reqId, signal } = beginRequest();
      setLoading(true);
      setErrorMsg("");

      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            cleaned
          )}&count=1&language=vi&format=json`,
          { signal }
        );
        if (!geoRes.ok) throw new Error("Geocoding failed");
        const geoData = await geoRes.json();

        if (reqId !== requestIdRef.current) return;

        if (!geoData.results || geoData.results.length === 0) {
          setErrorMsg(`Không tìm thấy thành phố "${cleaned}".`);
          setLoading(false);
          return;
        }

        const { latitude, longitude, name, country } = geoData.results[0];
        const label = country ? `${name}, ${country}` : name;
        await loadForecastByCoords(latitude, longitude, label, reqId, signal);

        if (reqId !== requestIdRef.current) return;
        setCity(name);
        setSearchInput(name);
        writeStorage(STORAGE_KEYS.weatherCity, name);
      } catch {
        if (reqId === requestIdRef.current) {
          setErrorMsg("Không thể tải dữ liệu thời tiết. Vui lòng thử lại.");
        }
      } finally {
        if (reqId === requestIdRef.current) setLoading(false);
      }
    },
    [loadForecastByCoords, beginRequest]
  );

  useEffect(() => {
    const initialCity = readStorage(STORAGE_KEYS.weatherCity, "Ho Chi Minh");
    fetchWeatherByCity(initialCity);
  }, [fetchWeatherByCity]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (widgetRef.current && !widgetRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchWeatherByCity(searchInput);
  };

  const handleUseGPS = () => {
    if (!("geolocation" in navigator)) {
      setErrorMsg("Trình duyệt không hỗ trợ định vị GPS.");
      return;
    }
    const { reqId, signal } = beginRequest();
    setLoading(true);
    setErrorMsg("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await loadForecastByCoords(
            pos.coords.latitude,
            pos.coords.longitude,
            "Vị trí hiện tại",
            reqId,
            signal
          );
          if (reqId === requestIdRef.current) setSearchInput("Vị trí hiện tại");
        } catch {
          if (reqId === requestIdRef.current) {
            setErrorMsg("Lỗi tải dự báo tại vị trí của bạn.");
          }
        } finally {
          if (reqId === requestIdRef.current) setLoading(false);
        }
      },
      () => {
        if (reqId === requestIdRef.current) {
          setErrorMsg("Bạn đã từ chối quyền vị trí. Hãy nhập tên thành phố.");
          setLoading(false);
        }
      },
      { timeout: 8000 }
    );
  };

  const handleRefresh = () => {
    if (weather) {
      const { reqId, signal } = beginRequest();
      setLoading(true);
      setErrorMsg("");
      loadForecastByCoords(weather.lat, weather.lon, weather.name, reqId, signal)
        .catch(() => {
          if (reqId === requestIdRef.current) setErrorMsg("Không thể làm mới dữ liệu.");
        })
        .finally(() => {
          if (reqId === requestIdRef.current) setLoading(false);
        });
    } else {
      fetchWeatherByCity(city);
    }
  };

  const handleToggleUnit = () => {
    const next = unit === "C" ? "F" : "C";
    setUnit(next);
    writeStorage(STORAGE_KEYS.weatherUnit, next);
  };

  const currentMeta = weather ? getWeatherMeta(weather.current.code) : null;
  const tip = useMemo(() => getSmartTip(weather), [weather]);

  const { weekMin, weekSpan } = useMemo(() => {
    if (!weather) return { weekMin: 0, weekSpan: 1 };
    const min = Math.min(...weather.daily.map((d) => d.minC));
    const max = Math.max(...weather.daily.map((d) => d.maxC));
    return { weekMin: min, weekSpan: Math.max(1, max - min) };
  }, [weather]);

  return (
    <div className="weather-wrapper" ref={widgetRef}>
      <button
        type="button"
        className={`weather-pill ${isOpen ? "active" : ""}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Mở dự báo thời tiết chi tiết"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {loading && !weather ? (
          <span>⏳ Đang tải...</span>
        ) : weather ? (
          <>
            <span className="weather-pill-icon">{currentMeta.icon}</span>
            <strong>{formatTemp(weather.current.tempC, unit)}</strong>
            <span className="weather-pill-city">{city}</span>
            {weather.current.rainNow >= 30 && (
              <span className="weather-pill-rain" title="Khả năng có mưa">
                💧 {weather.current.rainNow}%
              </span>
            )}
            <span className="weather-pill-caret">{isOpen ? "▲" : "▾"}</span>
          </>
        ) : (
          <span>⛅ Thời tiết ▾</span>
        )}
      </button>

      {isOpen && (
        <div
          className="weather-popover"
          role="dialog"
          aria-label="Dự báo thời tiết chi tiết"
        >
          <form className="weather-search-row" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Nhập tên thành phố..."
              aria-label="Tên thành phố"
            />
            <button type="submit" className="btn-primary weather-icon-btn" title="Tìm thành phố">
              Tìm
            </button>
            <button
              type="button"
              className="weather-icon-btn"
              onClick={handleUseGPS}
              title="Dùng vị trí GPS hiện tại"
              aria-label="Dùng vị trí GPS hiện tại"
            >
              📍
            </button>
            <button
              type="button"
              className="weather-icon-btn"
              onClick={handleToggleUnit}
              title="Chuyển đổi độ C / độ F"
            >
              °{unit}
            </button>
            <button
              type="button"
              className="weather-icon-btn"
              onClick={handleRefresh}
              disabled={loading}
              title="Làm mới dữ liệu"
              aria-label="Làm mới dữ liệu"
            >
              ↻
            </button>
          </form>

          {errorMsg && <p className="weather-error">{errorMsg}</p>}
          {loading && weather && (
            <div className="weather-updating-note">Đang cập nhật dữ liệu...</div>
          )}

          {weather && (
            <>
              <div className="weather-hero">
                <div>
                  <div className="weather-location">{weather.name}</div>
                  <div className="weather-hero-temp">
                    <span>{currentMeta.icon}</span>
                    <strong>{formatTemp(weather.current.tempC, unit)}</strong>
                  </div>
                  <div className="weather-condition">
                    {currentMeta.label} · Cảm giác như{" "}
                    {formatTemp(weather.current.feelsLikeC, unit)}
                  </div>
                </div>
                <small className="weather-updated">Cập nhật {weather.updatedAt}</small>
              </div>

              <div className="weather-metrics-grid">
                <div className="weather-metric-box">
                  <small>💧 Độ ẩm</small>
                  <strong>{weather.current.humidity}%</strong>
                </div>
                <div className="weather-metric-box">
                  <small>💨 Gió</small>
                  <strong>{weather.current.wind} km/h</strong>
                </div>
                <div className="weather-metric-box">
                  <small>☀️ UV tối đa</small>
                  <strong>{Math.round(weather.daily[0]?.uvMax ?? 0)}</strong>
                </div>
              </div>

              {tip && (
                <div className="weather-tip-banner">
                  <span>{tip.icon}</span>
                  <span>{tip.text}</span>
                </div>
              )}

              <div className="weather-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "hourly"}
                  className={`weather-tab-btn ${activeTab === "hourly" ? "active" : ""}`}
                  onClick={() => setActiveTab("hourly")}
                >
                  12 giờ tới
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "daily"}
                  className={`weather-tab-btn ${activeTab === "daily" ? "active" : ""}`}
                  onClick={() => setActiveTab("daily")}
                >
                  7 ngày tới
                </button>
              </div>

              {activeTab === "hourly" ? (
                <div className="weather-hourly-strip">
                  {weather.hourly.map((h) => {
                    const meta = getWeatherMeta(h.code);
                    return (
                      <div key={h.time} className="weather-hour-card">
                        <small>{h.hourLabel}</small>
                        <span className="weather-hour-icon" title={meta.label}>
                          {meta.icon}
                        </span>
                        <strong>{formatTempNum(h.tempC, unit)}</strong>
                        <span className="weather-rain-mini">
                          {h.rainProb > 0 ? `💧${h.rainProb}%` : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="weather-daily-list">
                  {weather.daily.map((d) => {
                    const meta = getWeatherMeta(d.code);
                    const leftPct = ((d.minC - weekMin) / weekSpan) * 100;
                    const widthPct = Math.max(8, ((d.maxC - d.minC) / weekSpan) * 100);
                    return (
                      <div key={d.dateStr} className="weather-daily-row">
                        <span className="weather-daily-name">{d.dayLabel}</span>
                        <span className="weather-daily-icon" title={meta.label}>
                          {meta.icon}
                        </span>
                        <span className="weather-daily-rain">
                          {d.rainProb >= 20 ? `💧${d.rainProb}%` : ""}
                        </span>
                        <div className="weather-range-group">
                          <span className="weather-temp-min">
                            {formatTempNum(d.minC, unit)}
                          </span>
                          <div className="weather-temp-track">
                            <div
                              className="weather-temp-fill"
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="weather-temp-max">
                            {formatTempNum(d.maxC, unit)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
