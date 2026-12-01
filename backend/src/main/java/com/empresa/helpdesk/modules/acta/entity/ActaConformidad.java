package com.empresa.helpdesk.modules.acta.entity;

import com.empresa.helpdesk.modules.ticket.entity.Ticket;
import com.empresa.helpdesk.modules.user.entity.User;
import com.empresa.helpdesk.modules.acta.enums.ActaEstado;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "actas_conformidad")
public class ActaConformidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false)
    private Ticket ticket;

    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "trabajos_realizados", columnDefinition = "TEXT", nullable = false)
    private String trabajosRealizados;

    @Column(columnDefinition = "TEXT")
    private String observaciones;

    @JdbcTypeCode(SqlTypes.LONGVARCHAR)
    @Column(name = "foto_data")
    private String fotoData;

    @JdbcTypeCode(SqlTypes.LONGVARCHAR)
    @Column(name = "firma_solicitante")
    private String firmaSolicitante;

    @JdbcTypeCode(SqlTypes.LONGVARCHAR)
    @Column(name = "firma_tecnico", nullable = false)
    private String firmaTecnico;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado_acta", nullable = false, length = 30)
    private ActaEstado estadoActa;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creado_por_id", nullable = false)
    private User creadoPor;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;
}