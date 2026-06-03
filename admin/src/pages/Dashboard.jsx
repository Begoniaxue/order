import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Tag } from 'antd';
import {
  DollarOutlined,
  ShoppingCartOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import request from '../utils/request';

function Dashboard() {
  const [statistics, setStatistics] = useState({
    totalRevenue: 0,
    orderCount: 0,
    completedCount: 0,
    pendingCount: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    loadStatistics();
    loadRecentOrders();
  }, []);

  const loadStatistics = async () => {
    try {
      const response = await request.get('/orders/statistics');
      setStatistics(response.data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  };

  const loadRecentOrders = async () => {
    try {
      const response = await request.get('/orders');
      setRecentOrders(response.data.slice(0, 10));
    } catch (error) {
      console.error('加载订单失败:', error);
    }
  };

  const orderColumns = [
    {
      title: '订单编号',
      dataIndex: 'orderNumber',
      key: 'orderNumber',
    },
    {
      title: '桌台',
      dataIndex: 'tableNumber',
      key: 'tableNumber',
      render: (text) => `${text}号桌`,
    },
    {
      title: '金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (text) => `¥${text.toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const statusMap = {
          pending: { color: 'orange', text: '待确认' },
          confirmed: { color: 'blue', text: '已确认' },
          preparing: { color: 'purple', text: '制作中' },
          ready: { color: 'cyan', text: '已就绪' },
          completed: { color: 'green', text: '已完成' },
          cancelled: { color: 'red', text: '已取消' },
        };
        const { color, text } = statusMap[status] || { color: 'default', text: status };
        return <Tag color={color}>{text}</Tag>;
      },
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
    },
  ];

  return (
    <div>
      <div className="page-title">数据概览</div>
      
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日营业额"
              value={statistics.totalRevenue}
              precision={2}
              prefix={<DollarOutlined />}
              suffix="元"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日订单数"
              value={statistics.orderCount}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已完成订单"
              value={statistics.completedCount}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="待处理订单"
              value={statistics.pendingCount}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="最近订单">
        <Table
          columns={orderColumns}
          dataSource={recentOrders}
          rowKey="_id"
          pagination={false}
        />
      </Card>
    </div>
  );
}

export default Dashboard;
