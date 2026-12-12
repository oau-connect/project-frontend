// Demo roster. Replace with tutorial-specific API data when available.
const records = [
    ['Tolu Adeyemi', 'CSC2023A118', 'CSC/2024/118', '200L CSC', 'Paid', '16:08'],
    ['Chidi Nwosu', 'CSC2023A141', 'CSC/2023/041', '300L CSC', 'Paid', '16:05'],
    ['Funmi Ola', 'CSC2023A160', 'CSC/2024/087', '200L CSC', 'Paid', '16:02'],
    ['Bola Martins', 'CSC2024A203', 'CSC/2024/203', '200L CSC', 'Paid'],
    ['Grace Udo', 'CSC2024A155', 'CSC/2024/155', '200L CSC', 'Paid'],
    ['Kemi Eze', 'CSC2023A152', 'CSC/2024/076', '200L CSC', 'Pending'],
    ['Ibrahim Adekunle', 'LAW2023A207', 'LAW/2025/207', '100L Law', 'Failed'],
    ['Seyi Ojo', 'CSC2023A112', 'CSC/2023/112', '300L CSC', 'Paid'],
    ['Ada Okafor', 'demo-09', 'CSC/2024/209', '200L CSC', 'Paid', '15:57'],
    ['Tunde Akin', 'demo-10', 'CSC/2024/210', '200L CSC', 'Paid', '15:56'],
    ['Mary James', 'demo-11', 'CSC/2024/211', '200L CSC', 'Paid', '15:55'],
    ['David Cole', 'demo-12', 'CSC/2024/212', '200L CSC', 'Paid', '15:54'],
    ['Aisha Yusuf', 'demo-13', 'CSC/2024/213', '200L CSC', 'Paid', '15:53'],
    ['Samuel Obi', 'demo-14', 'CSC/2024/214', '200L CSC', 'Paid', '15:52'],
    ['Ruth Bello', 'demo-15', 'CSC/2024/215', '200L CSC', 'Paid'],
    ['John Ade', 'demo-16', 'CSC/2024/216', '200L CSC', 'Paid'],
]

export const people = records.map(([name, id, matric, course, payment, time]) => ({
    name,
    id,
    matric,
    course,
    payment,
    paid: payment === 'Paid',
    time,
}))

export const initialCheckins = people.filter(person => person.time).map(person => person.id)
