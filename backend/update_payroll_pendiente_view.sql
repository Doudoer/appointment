CREATE OR REPLACE ALGORITHM=UNDEFINED SQL SECURITY INVOKER VIEW `v_payroll_resumen` AS
SELECT
    `p`.`id` AS `periodo_id`,
    `p`.`nombre` AS `periodo_nombre`,
    `p`.`fecha_inicio` AS `fecha_inicio`,
    `p`.`fecha_fin` AS `fecha_fin`,
    `p`.`tasa_bcv` AS `tasa_bcv`,
    `e`.`id` AS `empleado_id`,
    CONCAT(`e`.`nombre`, ' ', `e`.`apellido`) AS `empleado_nombre`,
    `te`.`nombre` AS `tipo_empleado`,
    COALESCE(`pd`.`total_produccion_usd`, 0) AS `total_produccion_usd`,
    COALESCE(`pd`.`total_produccion_usd`, 0) * `p`.`tasa_bcv` AS `total_produccion_bs`,
    COALESCE(`a`.`total_adelantos`, 0) AS `total_adelantos`,
    COALESCE(`a`.`total_efectivo`, 0) AS `total_efectivo`,
    COALESCE(`a`.`total_ahorro`, 0) AS `total_ahorro`,
    COALESCE(`a`.`total_pendiente`, 0) AS `total_pendiente`,
    COALESCE(`pd`.`total_produccion_usd`, 0)
        - COALESCE(`pd`.`total_deducciones_productos`, 0)
        - COALESCE(`a`.`total_adelantos`, 0)
        - COALESCE(`a`.`total_efectivo`, 0)
        - COALESCE(`a`.`total_ahorro`, 0)
        - COALESCE(`a`.`total_pendiente`, 0) AS `total_neto_usd`,
    (
        COALESCE(`pd`.`total_produccion_usd`, 0)
        - COALESCE(`pd`.`total_deducciones_productos`, 0)
        - COALESCE(`a`.`total_adelantos`, 0)
        - COALESCE(`a`.`total_efectivo`, 0)
        - COALESCE(`a`.`total_ahorro`, 0)
        - COALESCE(`a`.`total_pendiente`, 0)
    ) * `p`.`tasa_bcv` AS `total_neto_bs`
FROM (
    (
        (
            `payroll_periodos` `p`
            JOIN `payroll_empleados` `e`
        )
        JOIN `payroll_tipo_empleado` `te` ON `e`.`tipo_empleado_id` = `te`.`id`
    )
    LEFT JOIN (
        SELECT
            pd.`periodo_id`,
            pd.`empleado_id`,
            SUM(CASE WHEN pr.`categoria` = 'DEDUCCION' THEN 0 ELSE pd.`total_usd` END) AS `total_produccion_usd`,
            SUM(CASE WHEN pr.`categoria` = 'DEDUCCION' THEN -pd.`total_usd` ELSE 0 END) AS `total_deducciones_productos`
        FROM `payroll_produccion_detalle` pd
        JOIN `payroll_productos` pr ON pr.`id` = pd.`producto_id`
        GROUP BY pd.`periodo_id`, pd.`empleado_id`
    ) `pd` ON `pd`.`periodo_id` = `p`.`id` AND `pd`.`empleado_id` = `e`.`id`
)
LEFT JOIN (
    SELECT
        `periodo_id`,
        `empleado_id`,
        SUM(CASE WHEN `tipo` = 'ADELANTO' THEN `monto_usd` ELSE 0 END) AS `total_adelantos`,
        SUM(CASE WHEN `tipo` = 'EFECTIVO' THEN `monto_usd` ELSE 0 END) AS `total_efectivo`,
        SUM(CASE WHEN `tipo` = 'AHORRO' THEN `monto_usd` ELSE 0 END) AS `total_ahorro`,
        SUM(CASE WHEN `tipo` = 'PENDIENTE' THEN `monto_usd` ELSE 0 END) AS `total_pendiente`
    FROM `payroll_adelantos`
    GROUP BY `periodo_id`, `empleado_id`
) `a` ON `a`.`periodo_id` = `p`.`id` AND `a`.`empleado_id` = `e`.`empleado_id`
WHERE `e`.`activo` = 1
GROUP BY `p`.`id`, `e`.`id`;