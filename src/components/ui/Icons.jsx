const paths = {
  home: "M3 10 10 4Q12 2.4 14 4L21 10V18Q21 21 18 21H14.6V15.7Q14.6 14.5 13.3 14.5H10.7Q9.4 14.5 9.4 15.7V21H6Q3 21 3 18Z",
  prize: "M6 3.5H18V8.5Q18 15 12 15Q6 15 6 8.5ZM6 5H2V7Q2 11 7 11M18 5H22V7Q22 11 17 11M12 15V20M7 21H17",
  friends: "M2 20V18Q2 14 7 14H11Q16 14 16 18V20M5.5 7.5A3.5 3.5 0 1 0 12.5 7.5A3.5 3.5 0 1 0 5.5 7.5M16 4Q19 4.5 19 7.5Q19 10.5 16 11M18 14Q22 14.5 22 18V20",
  profile: "M3.5 21Q3.5 14 12 14Q20.5 14 20.5 21M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7",
  back: "M20 12H4M11 5 4 12 11 19",
  right: "M4 12H20M13 5 20 12 13 19",
  plus: "M5 12H19M12 5V19",
  close: "M6 6 18 18 M6 18 18 6",
  down: "M6 9 12 15 18 9",
  up: "M6 15 12 9 18 15",
  "arrow-up": "M12 19V5M5 12L12 5 19 12",
  info: "M12 11V17M12 7V7.1M2 12A10 10 0 1 1 22 12A10 10 0 1 1 2 12",
  lock: "M6 10H18Q20 10 20 12V19Q20 21 18 21H6Q4 21 4 19V12Q4 10 6 10ZM7.5 10V7A4.5 4.5 0 0 1 16.5 7V10M12 15V17",
  eye: "M2 12Q6 5 12 5Q18 5 22 12Q18 19 12 19Q6 19 2 12ZM9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12",
  copy: "M9 8H19Q21 8 21 10V19Q21 21 19 21H10Q8 21 8 19V9ZM15 5V3H3V15H5",
}

export function Icon({ name, size = 21 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

export function Star() {
  return <img className="currency-star" src="/orbit/star.webp" alt="Stars" draggable={false} />
}
