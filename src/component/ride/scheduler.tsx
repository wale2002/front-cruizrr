import { FC, useState } from "react";
import { Box, Text } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

interface Props {
  onChange: (value: string) => void;
}

const Scheduler: FC<Props> = ({ onChange }) => {
  const styles = {
    popup: {
      width: "100%",
      overflow: "hidden",
    },
    main: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
    },
    boxs: {
      width: "100%",
      backgroundColor: "var(--light-100)",
      border: "1px dashed var(--dark-300)",
      borderRadius: 12,
      padding: 2,
      display: "flex",
      alignItems: "center",
      cursor: "pointer",
    },
    box: {
      width: "100%",
      height: "100%",
      backgroundColor: "var(--light-200)",
      borderRadius: 10,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      fontSize: 12,
      fontWeight: 500,
      color: "var(--dark-200)",
      padding: 6,
    },
    selector: {
      display: "flex",
      flexDirection: "column",
      gap: 15,
    },
    select: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
    },
    icon: {
      width: 14,
      height: 14,
      color: "var(--dark-200)",
    },
    center: {
      display: "flex",
      alignItems: "center",
      gap: 6,
    },
    title: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-200)",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(7, 1fr)",
      gap: 12,
      justifyItems: "center",
      textAlign: "center",
    },
    text: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-200)",
    },
    span: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-200)",
    },
    active: {
      backgroundColor: "var(--light-200)",
      padding: "2px 6px",
      borderRadius: 6,
      color: "var(--dark-200)",
    },
    disabled: {
      opacity: 0.35,
      cursor: "not-allowed",
      textDecoration: "line-through",
    },
    error: {
      fontSize: 12,
      fontWeight: 500,
      color: "var(--red-300)",
      textAlign: "center",
    },
  } as const;

  const [activePicker, setActivePicker] = useState<"none" | "date" | "time">( "none" );
  const now = new Date();

  const months = [ "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December" ];

  const [month, setMonth] = useState(months[now.getMonth()]);
  const [year, setYear] = useState(now.getFullYear());

  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [error, setError] = useState("");

  const monthIndex = months.indexOf(month);

  const getDays = (year: number, monthIndex: number) =>
    new Array(new Date(year, monthIndex + 1, 0).getDate()) .fill(0) .map((_, i) => i + 1);

  const days = getDays(year, monthIndex);

  const mainDateDisplay = selectedDate ? `${months[monthIndex]} ${selectedDate}, ${year}` : "Select Date";
  const mainTimeDisplay = selectedTime ?? "Select Time";

  const [hoveredDate, setHoveredDate] = useState<number | null>(null);

  const getCandidate = (day: number, time = selectedTime || "00:00") =>
    new Date(
      year,
      monthIndex,
      day,
      Number(time.slice(0, 2)),
      Number(time.slice(3, 5)),
    );

  const isPastDate = (day: number) => {
    const candidate = new Date(year, monthIndex, day, 23, 59, 59, 999);
    return candidate.getTime() < Date.now();
  };

  const isPastTime = (time: string) => {
    if (selectedDate == null) return false;
    return getCandidate(selectedDate, time).getTime() < Date.now();
  };

  const handleSelectDate = (day: number) => {
    if (isPastDate(day)) return;
    setSelectedDate(day);
    setSelectedTime(null);
    setError("");
    setActivePicker("time");
  };

  const handlePrevMonth = () => {
    const idx = months.indexOf(month);
    const firstOfCurrentView = new Date(year, idx, 1);
    const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    if (firstOfCurrentView <= firstOfThisMonth) return;

    if (idx === 0) {
      setMonth(months[11]);
      setYear((y) => y - 1);
    } else setMonth(months[idx - 1]);
  };

  const handleNextMonth = () => {
    const idx = months.indexOf(month);
    if (idx === 11) {
      setMonth(months[0]);
      setYear((y) => y + 1);
    } else setMonth(months[idx + 1]);
  };

  return (
    <Box style={styles.popup}>
      {activePicker === "none" && (
        <Box style={styles.main}>
          <Box style={styles.boxs} onClick={() => setActivePicker("date")}>
            <Box style={styles.box}>{mainDateDisplay}</Box>
          </Box>

          <Box style={styles.boxs} onClick={() => setActivePicker("time")}>
            <Box style={styles.box}>{mainTimeDisplay}</Box>
          </Box>
        </Box>
      )}

      {activePicker === "date" && (
        <Box style={styles.selector}>
          <Box style={styles.select}>
            <IconChevronLeft onClick={handlePrevMonth} style={styles.icon} />

            <Box style={styles.center}>
              <Text style={styles.title}>{month}</Text>
              <Text style={styles.title}>{year}</Text>
            </Box>

            <IconChevronRight onClick={handleNextMonth} style={styles.icon} />
          </Box>

          <Box style={styles.grid}>
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <Text key={d} style={styles.text}>{d}</Text>
            ))}

            {days.map((d) => {
              const isSelected = selectedDate === d;
              const isHovered = hoveredDate === d;
              const isDisabled = isPastDate(d);

              return (
                <Text
                  key={d}
                  style={{
                    ...styles.span,
                    ...(isSelected ? styles.active : {}),
                    ...(isHovered && !isDisabled ? styles.active : {}),
                    ...(isDisabled ? styles.disabled : { cursor: "pointer" }),
                  }}
                  onClick={() => handleSelectDate(d)}
                  onMouseEnter={() => setHoveredDate(d)}
                  onMouseLeave={() => setHoveredDate(null)}
                >
                  {d}
                </Text>
              );
            })}
          </Box>
        </Box>
      )}

      {activePicker === "time" && (
        <Box style={styles.selector}>
          <Box style={{ ...styles.grid, gridTemplateColumns: "repeat(6, 1fr)" }}>
            {Array.from({ length: 24 }, (_, i) => {
              const time = `${i.toString().padStart(2, "0")}:00`;
              const isSelected = selectedTime === time;
              const isDisabled = isPastTime(time);

              return (
                <Text
                  key={i}
                  onClick={() => {
                    if (isDisabled) return;
                    setSelectedTime(time);
                    setError("");
                  }}
                  style={{
                    ...styles.span,
                    ...(isSelected ? styles.active : {}),
                    ...(isDisabled ? styles.disabled : { cursor: "pointer" }),
                  }}
                >
                  {time}
                </Text>
              );
            })}
          </Box>

          <Box style={styles.main}>
            <Box onClick={() => setActivePicker("none")} style={styles.boxs}>
              <Box style={styles.box}>Back</Box>
            </Box>
            <Box
              style={styles.boxs}
              onClick={() => {
                if (selectedDate != null && selectedTime) {
                  const candidate = getCandidate(selectedDate, selectedTime);
                  if (candidate.getTime() < Date.now()) {
                    setError("Choose a future pickup time.");
                    return;
                  }
                  onChange(candidate.toISOString());
                } else {
                  setError("Choose both date and time.");
                }
              }}
            >
              <Box style={styles.box}>Confirm</Box>
            </Box>
          </Box>

          {error && <Text style={styles.error}>{error}</Text>}
        </Box>
      )}
    </Box>
  );
};

export default Scheduler;
