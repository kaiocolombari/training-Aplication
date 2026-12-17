use crate::models::RosterAnalytics;
use serde_json::Value;

#[tauri::command]
pub(crate) fn analyze_roster(students: Vec<Value>) -> RosterAnalytics {
    let total = students.len();
    let mut active = 0;
    let mut pending = 0;
    let mut with_name = 0;
    let mut with_email = 0;
    let mut with_both = 0;
    for student in &students {
        let status = student
            .get("statusCadastro")
            .and_then(Value::as_str)
            .unwrap_or("APROVADO");
        if status == "APROVADO" {
            active += 1;
        }
        if status == "PENDENTE" {
            pending += 1;
        }
        let name = student
            .get("nomeCompleto")
            .and_then(Value::as_str)
            .map(|value| !value.trim().is_empty())
            .unwrap_or(false);
        let email = student
            .get("email")
            .and_then(Value::as_str)
            .map(|value| !value.trim().is_empty())
            .unwrap_or(false);
        if name {
            with_name += 1;
        }
        if email {
            with_email += 1;
        }
        if name && email {
            with_both += 1;
        }
    }
    RosterAnalytics {
        total,
        active,
        pending,
        with_name,
        with_email,
        with_mass: 0,
        with_height: 0,
        with_both,
        completeness_percent: if total == 0 {
            0
        } else {
            ((with_both * 100) / total) as u8
        },
    }
}
