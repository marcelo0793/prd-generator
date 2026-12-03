# PRD para integrar la tarjeta SUBE a Ualá

## 1. Resumen
Este documento describe los requisitos de producto para integrar la tarjeta SUBE con la app de Ualá en Argentina. El objetivo principal es aumentar la cantidad de usuarios activos mensuales (MAU) al simplificar los pagos de transporte público. La integración busca facilitar una tarea cotidiana e incentivar el uso de la app.

## 2. Contactos
| Nombre | Rol | Responsabilidad |
|---|---|---|
| Juan Pérez | Product Manager | Lidera la estrategia y el desarrollo del producto. |
| María González | Diseñadora UX | Diseña la experiencia de usuario y los prototipos. |
| Carlos Ruiz | Líder de Ingeniería | Coordina la implementación técnica y la integración. |

## 3. Contexto
La integración responde a una demanda creciente de soluciones de pago digitales para el transporte público. Cada vez más personas usan apps para sus transacciones cotidianas. En el escenario de este ejemplo, Ualá detectó un aumento en la cantidad de usuarios que buscan simplificar los pagos de sus viajes.

## 4. Objetivo
- **Objetivo.** Permitir que los usuarios carguen y usen su tarjeta SUBE desde la app de Ualá.
- **Importancia.** Simplificar los pagos de transporte, mejorar la satisfacción y fomentar la fidelización.
- **Beneficios.** Los usuarios ganan una forma más simple de gestionar sus pagos de transporte. Ualá busca aumentar el uso de la app y la retención.
- **Alineación con la visión.** La iniciativa apoya el objetivo de Ualá de liderar las soluciones financieras digitales en América Latina.
- **Métricas de éxito.**
  - **Indicador clave.** Aumentar un 20 % los usuarios activos mensuales durante los primeros tres meses.
  - **Métrica de usuarios.** Alcanzar al menos 50.000 usuarios activos nuevos en el mismo período.
  - **Métrica de negocio.** Aumentar un 15 % el volumen de transacciones en la app.

## 5. Segmentos de mercado
| Segmento | Descripción |
|---|---|
| Usuarios frecuentes del transporte público | Personas que viajan regularmente por trabajo o estudio. |
| Turistas | Visitantes que usan el transporte público para recorrer las ciudades. |
| Estudiantes | Jóvenes que necesitan opciones de transporte económicas. |

### Restricciones de mercado
- **Geografía.** Zonas urbanas de Argentina con sistemas de transporte público.
- **Idioma.** Usuarios principalmente hispanohablantes.
- **Regulación.** Cumplimiento de las normas financieras locales y de las autoridades de transporte.

### Estimaciones de tamaño de mercado
| Mercado | Clientes estimados | Ingresos estimados |
|---|---|---|
| Mercado total (TAM) | 10 millones | $200 millones |
| Mercado al que se puede atender (SAM) | 5 millones | $100 millones |
| Mercado que se puede captar (SOM) | 1 millón | $20 millones |

El segmento prioritario para el lanzamiento es el de usuarios frecuentes del transporte público. El objetivo es impulsar la adopción inicial en ese grupo antes de ampliar la solución a otros segmentos.

## 6. Propuestas de valor
### Usuarios frecuentes del transporte público
- **Para quién.** Personas que viajan habitualmente por trabajo o estudio.
- **Por qué importa.** Necesitan una forma rápida y accesible de pagar el transporte.
- **Situación actual.** Llevar y gestionar una tarjeta física puede resultar incómodo.
- **Cómo funciona.** La integración con Ualá agiliza las operaciones de pago.
- **Resultado esperado.** Los usuarios gestionan sus viajes con menos pasos.
- **Alternativas.** Frente a otras opciones de pago, Ualá reúne la gestión de la SUBE y otras operaciones financieras en una sola app.

### Turistas
- **Para quién.** Turistas que visitan Argentina.
- **Por qué importa.** Necesitan una forma sencilla de usar el transporte público.
- **Situación actual.** Pueden tener dudas sobre los medios de pago locales y el uso de la tarjeta.
- **Cómo funciona.** La app permite cargar y administrar la SUBE desde una interfaz sencilla.
- **Resultado esperado.** Los turistas pueden moverse con mayor facilidad y entender cuánto gastan en transporte.
- **Alternativas.** Otros medios de pago pueden ofrecer distintos niveles de comodidad y claridad sobre el tipo de cambio.

### Estudiantes
- **Para quién.** Estudiantes que necesitan opciones de transporte económicas.
- **Por qué importa.** Viajan con frecuencia y suelen tener un presupuesto limitado.
- **Situación actual.** Les cuesta hacer un seguimiento de lo que gastan en transporte.
- **Cómo funciona.** Ualá ofrece descuentos o promociones para estudiantes.
- **Resultado esperado.** Los estudiantes pueden viajar más y reducir su gasto en transporte.
- **Alternativas.** Algunos métodos tradicionales de carga requieren acercarse a un punto físico y ofrecen menos flexibilidad.

## 7. Solución
### 7.1 UX y prototipos
1. **Vinculación inicial.** Flujo guiado para vincular la tarjeta SUBE con la cuenta de Ualá.
2. **Carga de saldo.** Flujo simple para agregar fondos a la tarjeta.
3. **Resumen de transacciones.** Pantalla con los gastos recientes de transporte.
4. **Notificaciones push.** Avisos de saldo bajo o transacciones completadas.
5. **Soporte al cliente.** Acceso a un chat o a preguntas frecuentes dentro de la app.

### 7.2 Funcionalidades clave
- Vincular la tarjeta SUBE con la app de Ualá.
- Consultar el saldo de la SUBE en tiempo real.
- Cargar saldo mediante distintos medios de pago.
- Consultar el historial de viajes, transacciones y gastos.
- Acceder a promociones para estudiantes o usuarios frecuentes.
- Reportar problemas y sugerir mejoras desde la app.
- Cifrar las transacciones para proteger los pagos.
- Usar la interfaz en español o en inglés.

### 7.3 Tecnología (opcional)
La solución propuesta contempla usar las APIs de Ualá y del sistema SUBE para integrar las operaciones. Las preferencias de los usuarios y los registros de transacciones se almacenarían de forma segura en una base de datos en la nube.

### 7.4 Supuestos
- **Valor.** Los usuarios están dispuestos a adoptar una solución móvil por la comodidad que ofrece.
- **Usabilidad.** Personas con distintos niveles de familiaridad con la tecnología podrán completar los flujos principales sin ayuda.
- **Viabilidad de negocio.** Es posible acordar con SUBE las condiciones necesarias para operar la integración.
- **Factibilidad técnica.** Los sistemas permiten implementar la integración dentro del plazo y el presupuesto previstos.

## 8. Lanzamiento
| Etapa | Qué incluye |
|---|---|
| Ahora | Implementar la integración inicial en el backend, diseñar la interfaz y probar los flujos con un grupo reducido. |
| Después | Lanzar una beta para un grupo limitado, recopilar comentarios y ajustar la solución. |
| Más adelante | Hacer el lanzamiento general con campañas de promoción, materiales para guiar a los usuarios y mejoras en la atención al cliente. |
