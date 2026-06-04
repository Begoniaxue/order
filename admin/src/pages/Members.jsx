import React, { useState, useEffect } from 'react';
import {
  Table, Button, Modal, Form, Input, InputNumber, Select,
  Tag, message, Space, Popconfirm, Drawer, Tabs, Image,
  Radio, DatePicker, Card, Avatar, Statistic, Row, Col
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined,
  EyeOutlined, WalletOutlined, GiftOutlined, StopOutlined,
  PlayCircleOutlined, UserOutlined, HistoryOutlined,
  CreditCardOutlined, DollarOutlined
} from '@ant-design/icons';
import request from '../utils/request';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;
const { TabPane } = Tabs;

function Members() {
  const [members, setMembers] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchForm] = Form.useForm();

  const [balanceModalVisible, setBalanceModalVisible] = useState(false);
  const [pointsModalVisible, setPointsModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentMember, setCurrentMember] = useState(null);
  const [balanceForm] = Form.useForm();
  const [pointsForm] = Form.useForm();

  const [consumeRecords, setConsumeRecords] = useState([]);
  const [storedRecords, setStoredRecords] = useState([]);
  const [pointsRecords, setPointsRecords] = useState([]);

  useEffect(() => {
    loadMembers();
    loadLevels();
  }, []);

  const loadMembers = async (params = {}) => {
    setLoading(true);
    try {
      const response = await request.get('/members', { params });
      setMembers(response.data.members || response.data || []);
    } catch (error) {
      console.error('加载会员列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadLevels = async () => {
    try {
      const response = await request.get('/member-levels');
      setLevels(response.data || []);
    } catch (error) {
      console.error('加载会员等级失败:', error);
    }
  };

  const handleSearch = (values) => {
    loadMembers(values);
  };

  const handleReset = () => {
    searchForm.resetFields();
    loadMembers();
  };

  const handleViewDetail = async (record) => {
    setCurrentMember(record);
    setDrawerVisible(true);
    try {
      const [consumeRes, storedRes, pointsRes] = await Promise.all([
        request.get(`/members/${record._id}/consume-records`),
        request.get(`/members/${record._id}/stored-records`),
        request.get(`/members/${record._id}/points-records`)
      ]);
      setConsumeRecords(consumeRes.data || []);
      setStoredRecords(storedRes.data || []);
      setPointsRecords(pointsRes.data || []);
    } catch (error) {
      console.error('加载会员记录失败:', error);
    }
  };

  const handleAdjustBalance = (record) => {
    setCurrentMember(record);
    balanceForm.resetFields();
    balanceForm.setFieldsValue({ type: 'increase' });
    setBalanceModalVisible(true);
  };

  const handleAdjustPoints = (record) => {
    setCurrentMember(record);
    pointsForm.resetFields();
    pointsForm.setFieldsValue({ type: 'increase' });
    setPointsModalVisible(true);
  };

  const handleBalanceSubmit = async (values) => {
    try {
      await request.post(`/members/${currentMember._id}/adjust-balance`, {
        amount: values.type === 'decrease' ? -values.amount : values.amount,
        remark: values.remark
      });
      message.success('余额调整成功');
      setBalanceModalVisible(false);
      loadMembers();
    } catch (error) {
      console.error('余额调整失败:', error);
    }
  };

  const handlePointsSubmit = async (values) => {
    try {
      await request.post(`/members/${currentMember._id}/adjust-points`, {
        points: values.type === 'decrease' ? -values.points : values.points,
        remark: values.remark
      });
      message.success('积分调整成功');
      setPointsModalVisible(false);
      loadMembers();
    } catch (error) {
      console.error('积分调整失败:', error);
    }
  };

  const handleToggleStatus = async (record) => {
    try {
      const newStatus = record.status === 'active' ? 'disabled' : 'active';
      await request.put(`/members/${record._id}`, { status: newStatus });
      message.success(newStatus === 'active' ? '会员已启用' : '会员已禁用');
      loadMembers();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const getStatusColor = (status) => {
    return status === 'active' ? 'green' : 'red';
  };

  const getStatusText = (status) => {
    return status === 'active' ? '正常' : '禁用';
  };

  const getLevelColor = (level) => {
    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'];
    if (!Array.isArray(levels) || levels.length === 0) return colors[0];
    const levelId = typeof level === 'object' ? level?._id : level;
    const index = levels.findIndex(l => l._id === levelId);
    return index >= 0 ? colors[index % colors.length] : colors[0];
  };

  const columns = [
    {
      title: '会员号',
      dataIndex: 'memberNo',
      key: 'memberNo',
      width: 120,
    },
    {
      title: '头像',
      dataIndex: 'avatar',
      key: 'avatar',
      width: 80,
      render: (avatar) => (
        <Avatar
          src={avatar}
          icon={<UserOutlined />}
          size={40}
        />
      ),
    },
    {
      title: '昵称',
      dataIndex: 'nickname',
      key: 'nickname',
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 130,
    },
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      render: (_, record) => (
        <Tag color={getLevelColor(record)}>
          {record.level?.name || '普通会员'}
        </Tag>
      ),
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      render: (balance) => `¥${(balance || 0).toFixed(2)}`,
    },
    {
      title: '积分',
      dataIndex: 'points',
      key: 'points',
      render: (points) => points || 0,
    },
    {
      title: '消费次数',
      dataIndex: 'consumeCount',
      key: 'consumeCount',
      render: (count) => count || 0,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          <Button
            type="link"
            icon={<WalletOutlined />}
            onClick={() => handleAdjustBalance(record)}
          >
            余额
          </Button>
          <Button
            type="link"
            icon={<GiftOutlined />}
            onClick={() => handleAdjustPoints(record)}
          >
            积分
          </Button>
          <Popconfirm
            title={`确定要${record.status === 'active' ? '禁用' : '启用'}该会员吗？`}
            onConfirm={() => handleToggleStatus(record)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger={record.status === 'active'}
              icon={record.status === 'active' ? <StopOutlined /> : <PlayCircleOutlined />}
            >
              {record.status === 'active' ? '禁用' : '启用'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const consumeColumns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo' },
    { title: '消费金额', dataIndex: 'amount', key: 'amount', render: v => `¥${v.toFixed(2)}` },
    { title: '获得积分', dataIndex: 'points', key: 'points' },
    { title: '消费时间', dataIndex: 'createdAt', key: 'createdAt', render: v => dayjs(v).format('YYYY-MM-DD HH:mm') },
  ];

  const storedColumns = [
    { title: '类型', dataIndex: 'type', key: 'type', render: v => v === 'recharge' ? '充值' : '消费' },
    { title: '金额', dataIndex: 'amount', key: 'amount', render: (v, r) => `${r.type === 'recharge' ? '+' : '-'}¥${Math.abs(v).toFixed(2)}` },
    { title: '余额', dataIndex: 'balance', key: 'balance', render: v => `¥${v.toFixed(2)}` },
    { title: '备注', dataIndex: 'remark', key: 'remark' },
    { title: '时间', dataIndex: 'createdAt', key: 'createdAt', render: v => dayjs(v).format('YYYY-MM-DD HH:mm') },
  ];

  const pointsColumns = [
    { title: '类型', dataIndex: 'type', key: 'type', render: v => v === 'earn' ? '获得' : '消耗' },
    { title: '积分', dataIndex: 'points', key: 'points', render: (v, r) => `${r.type === 'earn' ? '+' : '-'}${Math.abs(v)}` },
    { title: '剩余积分', dataIndex: 'balance', key: 'balance' },
    { title: '备注', dataIndex: 'remark', key: 'remark' },
    { title: '时间', dataIndex: 'createdAt', key: 'createdAt', render: v => dayjs(v).format('YYYY-MM-DD HH:mm') },
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>会员列表</div>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Form
          form={searchForm}
          layout="inline"
          onFinish={handleSearch}
          style={{ gap: 16, display: 'flex', flexWrap: 'wrap' }}
        >
          <Form.Item name="phone" label="手机号">
            <Input placeholder="请输入手机号" style={{ width: 150 }} />
          </Form.Item>
          <Form.Item name="memberNo" label="会员号">
            <Input placeholder="请输入会员号" style={{ width: 150 }} />
          </Form.Item>
          <Form.Item name="levelId" label="会员等级">
            <Select placeholder="请选择等级" style={{ width: 150 }} allowClear>
              {levels.map(level => (
                <Option key={level._id} value={level._id}>{level.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                搜索
              </Button>
              <Button onClick={handleReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Table
        columns={columns}
        dataSource={members}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="调整余额"
        open={balanceModalVisible}
        onCancel={() => setBalanceModalVisible(false)}
        footer={null}
        width={450}
      >
        <Form
          form={balanceForm}
          layout="vertical"
          onFinish={handleBalanceSubmit}
        >
          <Form.Item label="当前会员">
            <div>{currentMember?.nickname} ({currentMember?.phone})</div>
            <div style={{ color: '#999', fontSize: 12 }}>当前余额：¥{(currentMember?.balance || 0).toFixed(2)}</div>
          </Form.Item>
          <Form.Item
            name="type"
            label="调整类型"
            rules={[{ required: true, message: '请选择调整类型' }]}
          >
            <Radio.Group>
              <Radio value="increase">增加</Radio>
              <Radio value="decrease">减少</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="amount"
            label="调整金额"
            rules={[{ required: true, message: '请输入调整金额' }]}
          >
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="请输入金额"
              prefix="¥"
            />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              确认调整
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="调整积分"
        open={pointsModalVisible}
        onCancel={() => setPointsModalVisible(false)}
        footer={null}
        width={450}
      >
        <Form
          form={pointsForm}
          layout="vertical"
          onFinish={handlePointsSubmit}
        >
          <Form.Item label="当前会员">
            <div>{currentMember?.nickname} ({currentMember?.phone})</div>
            <div style={{ color: '#999', fontSize: 12 }}>当前积分：{currentMember?.points || 0}</div>
          </Form.Item>
          <Form.Item
            name="type"
            label="调整类型"
            rules={[{ required: true, message: '请选择调整类型' }]}
          >
            <Radio.Group>
              <Radio value="increase">增加</Radio>
              <Radio value="decrease">减少</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="points"
            label="调整积分"
            rules={[{ required: true, message: '请输入调整积分' }]}
          >
            <InputNumber
              min={0}
              step={1}
              style={{ width: '100%' }}
              placeholder="请输入积分"
            />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              确认调整
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="会员详情"
        placement="right"
        width={700}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      >
        {currentMember && (
          <>
            <Card style={{ marginBottom: 16 }}>
              <Row gutter={16}>
                <Col span={18}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <Avatar
                      size={64}
                      src={currentMember.avatar}
                      icon={<UserOutlined />}
                    />
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 'bold' }}>{currentMember.nickname}</div>
                      <div style={{ color: '#999' }}>
                        会员号：{currentMember.memberNo} | 手机号：{currentMember.phone}
                      </div>
                      <Tag color={getLevelColor(currentMember)} style={{ marginTop: 8 }}>
                        {currentMember.level?.name || '普通会员'}
                      </Tag>
                      <Tag color={getStatusColor(currentMember.status)}>
                        {getStatusText(currentMember.status)}
                      </Tag>
                    </div>
                  </div>
                </Col>
              </Row>
              <Row gutter={16} style={{ marginTop: 16 }}>
                <Col span={8}>
                  <Statistic
                    title="账户余额"
                    value={currentMember.balance || 0}
                    prefix="¥"
                    valueStyle={{ color: '#ff6b35' }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="可用积分"
                    value={currentMember.points || 0}
                    valueStyle={{ color: '#faad14' }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="消费次数"
                    value={currentMember.consumeCount || 0}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Col>
              </Row>
            </Card>

            <Tabs defaultActiveKey="1">
              <TabPane tab="消费记录" key="1">
                <Table
                  columns={consumeColumns}
                  dataSource={consumeRecords}
                  rowKey="_id"
                  pagination={{ pageSize: 5 }}
                  size="small"
                />
              </TabPane>
              <TabPane tab="储值记录" key="2">
                <Table
                  columns={storedColumns}
                  dataSource={storedRecords}
                  rowKey="_id"
                  pagination={{ pageSize: 5 }}
                  size="small"
                />
              </TabPane>
              <TabPane tab="积分记录" key="3">
                <Table
                  columns={pointsColumns}
                  dataSource={pointsRecords}
                  rowKey="_id"
                  pagination={{ pageSize: 5 }}
                  size="small"
                />
              </TabPane>
            </Tabs>
          </>
        )}
      </Drawer>
    </div>
  );
}

export default Members;
